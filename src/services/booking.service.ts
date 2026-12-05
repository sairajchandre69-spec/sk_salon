import { Op, Transaction } from 'sequelize';
import sequelize from '../config/database';
import { Booking, Service, Staff } from '../models';
import { BadRequestError, NotFoundError, ConflictError } from '../utils/errors';

export interface CreateBookingInput {
  service_id: number;
  staff_id?: number | null;
  booking_date: string; // YYYY-MM-DD
  start_time: string;   // HH:MM:SS or HH:MM
  customer_note?: string | null;
}

export interface AvailableSlot {
  start_time: string;
  end_time: string;
  available_staff: Array<{ id: number; name: string; specialization: string }>;
}

export class BookingService {
  /**
   * Helper to format time strings consistently to HH:MM:SS
   */
  private normalizeTime(time: string): string {
    const parts = time.split(':');
    const hh = parts[0].padStart(2, '0');
    const mm = (parts[1] || '00').padStart(2, '0');
    const ss = (parts[2] || '00').padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  /**
   * Calculates appointment end time from start time and duration in minutes.
   */
  public calculateEndTime(startTime: string, durationMinutes: number): string {
    const normalized = this.normalizeTime(startTime);
    const [hours, minutes] = normalized.split(':').map(Number);
    const totalStartMinutes = hours * 60 + minutes;
    const totalEndMinutes = totalStartMinutes + durationMinutes;

    const endHours = Math.floor(totalEndMinutes / 60) % 24;
    const endMins = totalEndMinutes % 60;

    return `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}:00`;
  }

  /**
   * Creates a new booking with ACID transaction and row-level locking to prevent race conditions and overlapping.
   */
  public async createBooking(customerId: number, input: CreateBookingInput): Promise<Booking> {
    const normalizedStartTime = this.normalizeTime(input.start_time);

    // Validate booking date is not in the past
    const today = new Date().toISOString().split('T')[0];
    if (input.booking_date < today) {
      throw new BadRequestError('Cannot create a booking for a past date');
    }

    return sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (t: Transaction) => {
        // 1. Fetch Service and lock row for duration calculation
        const service = await Service.findOne({
          where: { id: input.service_id, is_active: true },
          transaction: t,
        });

        if (!service) {
          throw new NotFoundError('Selected service does not exist or is inactive');
        }

        // 2. Calculate accurate end time based on service duration
        const calculatedEndTime = this.calculateEndTime(normalizedStartTime, service.duration_minutes);

        let assignedStaffId: number | null = null;

        // 3. If customer selected a specific staff member
        if (input.staff_id) {
          // Lock staff row with SELECT FOR UPDATE to serialize concurrent bookings for this staff
          const staff = await Staff.findOne({
            where: { id: input.staff_id, is_active: true },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          if (!staff) {
            throw new NotFoundError('Requested staff member is not found or is currently inactive');
          }

          // Check if this staff already has an overlapping active booking
          const overlappingBooking = await Booking.findOne({
            where: {
              staff_id: staff.id,
              booking_date: input.booking_date,
              status: { [Op.in]: ['pending', 'accepted'] },
              [Op.and]: [
                { start_time: { [Op.lt]: calculatedEndTime } },
                { end_time: { [Op.gt]: normalizedStartTime } },
              ],
            },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          if (overlappingBooking) {
            throw new ConflictError(
              `Staff member ${staff.name} is already booked from ${overlappingBooking.start_time} to ${overlappingBooking.end_time} on ${input.booking_date}`
            );
          }

          assignedStaffId = staff.id;
        } else {
          // 4. Auto-assignment strategy: find available active staff member who has no clashes
          const allActiveStaff = await Staff.findAll({
            where: { is_active: true },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          for (const staffMember of allActiveStaff) {
            const hasClash = await Booking.findOne({
              where: {
                staff_id: staffMember.id,
                booking_date: input.booking_date,
                status: { [Op.in]: ['pending', 'accepted'] },
                [Op.and]: [
                  { start_time: { [Op.lt]: calculatedEndTime } },
                  { end_time: { [Op.gt]: normalizedStartTime } },
                ],
              },
              transaction: t,
              lock: t.LOCK.UPDATE,
            });

            if (!hasClash) {
              assignedStaffId = staffMember.id;
              break;
            }
          }
          // If no staff is currently available, assignedStaffId remains null and admin can assign later
        }

        // 5. Persist the Booking record
        const booking = await Booking.create(
          {
            customer_id: customerId,
            service_id: service.id,
            staff_id: assignedStaffId,
            booking_date: input.booking_date,
            start_time: normalizedStartTime,
            end_time: calculatedEndTime,
            status: 'pending',
            customer_note: input.customer_note || null,
            rejection_reason: null,
          },
          { transaction: t }
        );

        // 6. Reload with associations for rich response
        return (await Booking.findByPk(booking.id, {
          include: [
            { model: Service, as: 'service' },
            { model: Staff, as: 'staff' },
          ],
          transaction: t,
        })) as Booking;
      }
    );
  }

  /**
   * Checks available appointment slots for a given date and service duration.
   */
  public async checkAvailableSlots(
    serviceId: number,
    date: string,
    staffId?: number
  ): Promise<AvailableSlot[]> {
    const service = await Service.findOne({ where: { id: serviceId, is_active: true } });
    if (!service) {
      throw new NotFoundError('Service not found or is inactive');
    }

    // Business hours: 09:00 to 18:00 (in 30-minute intervals)
    const businessStartMinute = 9 * 60;  // 09:00 AM
    const businessEndMinute = 18 * 60;   // 06:00 PM
    const slotStepMinutes = 30;

    const staffWhere: Record<string, any> = { is_active: true };
    if (staffId) {
      staffWhere.id = staffId;
    }

    const availableStaffList = await Staff.findAll({ where: staffWhere });
    if (availableStaffList.length === 0) {
      return [];
    }

    // Fetch existing active bookings for that date
    const existingBookings = await Booking.findAll({
      where: {
        booking_date: date,
        status: { [Op.in]: ['pending', 'accepted'] },
        staff_id: { [Op.ne]: null },
      },
    });

    const slots: AvailableSlot[] = [];

    for (let currentMinute = businessStartMinute; currentMinute + service.duration_minutes <= businessEndMinute; currentMinute += slotStepMinutes) {
      const slotStartHours = Math.floor(currentMinute / 60);
      const slotStartMins = currentMinute % 60;
      const slotStartTime = `${String(slotStartHours).padStart(2, '0')}:${String(slotStartMins).padStart(2, '0')}:00`;
      const slotEndTime = this.calculateEndTime(slotStartTime, service.duration_minutes);

      // Find which staff members are free during this slot
      const freeStaff = availableStaffList.filter((staff) => {
        const staffHasClash = existingBookings.some((booking) => {
          if (booking.staff_id !== staff.id) return false;
          // Overlap check
          return slotStartTime < booking.end_time && slotEndTime > booking.start_time;
        });
        return !staffHasClash;
      });

      if (freeStaff.length > 0) {
        slots.push({
          start_time: slotStartTime,
          end_time: slotEndTime,
          available_staff: freeStaff.map((s) => ({
            id: s.id,
            name: s.name,
            specialization: s.specialization,
          })),
        });
      }
    }

    return slots;
  }

  /**
   * Retrieves paginated booking history for a specific customer.
   */
  public async getCustomerBookings(
    customerId: number,
    options: { status?: string; page?: number; limit?: number } = {}
  ): Promise<{ bookings: Booking[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 10));
    const offset = (page - 1) * limit;

    const where: Record<string, any> = { customer_id: customerId };
    if (options.status) {
      where.status = options.status;
    }

    const { rows: bookings, count: total } = await Booking.findAndCountAll({
      where,
      limit,
      offset,
      order: [
        ['booking_date', 'DESC'],
        ['start_time', 'DESC'],
      ],
      include: [
        { model: Service, as: 'service' },
        { model: Staff, as: 'staff' },
      ],
    });

    return {
      bookings,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves a single booking details for the authenticated customer.
   */
  public async getBookingDetails(customerId: number, bookingId: number): Promise<Booking> {
    const booking = await Booking.findOne({
      where: {
        id: bookingId,
        customer_id: customerId,
      },
      include: [
        { model: Service, as: 'service' },
        { model: Staff, as: 'staff' },
      ],
    });

    if (!booking) {
      throw new NotFoundError('Booking record not found');
    }

    return booking;
  }

  /**
   * Allows customer to cancel a pending or accepted booking.
   */
  public async cancelBooking(customerId: number, bookingId: number): Promise<Booking> {
    const booking = await Booking.findOne({
      where: {
        id: bookingId,
        customer_id: customerId,
      },
    });

    if (!booking) {
      throw new NotFoundError('Booking record not found');
    }

    if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
      throw new BadRequestError(`Cannot cancel booking with current status: ${booking.status}`);
    }

    booking.status = 'cancelled';
    await booking.save();

    return booking;
  }
}

export default new BookingService();
