import { Op, Transaction } from 'sequelize';
import sequelize from '../config/database';
import { Booking, Salon, Service, Staff } from '../models';
import {
  BadRequestError,
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from '../utils/errors';
import { normalizePagination } from '../utils/pagination';

export interface CreateBookingInput {
  salon_id?: number | null;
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
  private normalizeTime(time: string): string {
    const parts = time.split(':');
    const hh = parts[0].padStart(2, '0');
    const mm = (parts[1] || '00').padStart(2, '0');
    const ss = (parts[2] || '00').padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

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
   * Creates a new salon-scoped booking with ACID transaction and row-level locking.
   */
  public async createBooking(customerId: number, input: CreateBookingInput): Promise<Booking> {
    const normalizedStartTime = this.normalizeTime(input.start_time);

    const today = new Date().toISOString().split('T')[0];
    if (input.booking_date < today) {
      throw new BadRequestError('Cannot create a booking for a past date');
    }

    return sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (t: Transaction) => {
        // 1. Fetch Service and verify Salon operational status
        const service = await Service.findOne({
          where: { id: input.service_id, is_active: true },
          transaction: t,
        });

        if (!service) {
          throw new NotFoundError('Selected service does not exist or is inactive');
        }

        if (input.salon_id && Number(input.salon_id) !== service.salon_id) {
          throw new BadRequestError('Selected service does not belong to the chosen salon');
        }

        const salon = await Salon.findByPk(service.salon_id, { transaction: t });
        if (!salon) {
          throw new NotFoundError('Salon for the selected service was not found');
        }
        if (!salon.isOperational()) {
          throw new ForbiddenError(
            `Salon '${salon.salon_name}' is currently ${salon.status} and cannot accept new bookings`
          );
        }

        const salonId = salon.id;
        const calculatedEndTime = this.calculateEndTime(
          normalizedStartTime,
          service.duration_minutes
        );

        let assignedStaffId: number | null = null;

        // 2. Staff validation / auto-assignment strictly within salonId
        if (input.staff_id) {
          const staff = await Staff.findOne({
            where: { id: input.staff_id, salon_id: salonId, is_active: true },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          if (!staff) {
            throw new NotFoundError(
              'Requested staff member was not found in this salon or is currently inactive'
            );
          }

          const overlappingBooking = await Booking.findOne({
            where: {
              salon_id: salonId,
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
          const allActiveStaff = await Staff.findAll({
            where: { salon_id: salonId, is_active: true },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          for (const staffMember of allActiveStaff) {
            const hasClash = await Booking.findOne({
              where: {
                salon_id: salonId,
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
        }

        // 3. Persist booking with authoritative salon_id
        const booking = await Booking.create(
          {
            salon_id: salonId,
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

        return (await Booking.findByPk(booking.id, {
          include: [
            { model: Salon, as: 'salon', attributes: ['id', 'salon_code', 'salon_name', 'city', 'address'] },
            { model: Service, as: 'service' },
            { model: Staff, as: 'staff' },
          ],
          transaction: t,
        })) as Booking;
      }
    );
  }

  /**
   * Checks available appointment slots for a service within its salon.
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

    const salon = await Salon.findByPk(service.salon_id, {
      attributes: ['id', 'status', 'is_active', 'salon_name'],
    });
    if (!salon || !salon.isOperational()) {
      throw new ForbiddenError('This salon is currently not accepting bookings');
    }

    const businessStartMinute = 9 * 60;
    const businessEndMinute = 18 * 60;
    const slotStepMinutes = 30;

    const staffWhere: Record<string, unknown> = {
      salon_id: service.salon_id,
      is_active: true,
    };
    if (staffId) {
      staffWhere.id = staffId;
    }

    const availableStaffList = await Staff.findAll({ where: staffWhere });
    if (availableStaffList.length === 0) {
      return [];
    }

    const existingBookings = await Booking.findAll({
      where: {
        salon_id: service.salon_id,
        booking_date: date,
        status: { [Op.in]: ['pending', 'accepted'] },
        staff_id: { [Op.ne]: null },
      },
    });

    const slots: AvailableSlot[] = [];

    for (
      let currentMinute = businessStartMinute;
      currentMinute + service.duration_minutes <= businessEndMinute;
      currentMinute += slotStepMinutes
    ) {
      const slotStartHours = Math.floor(currentMinute / 60);
      const slotStartMins = currentMinute % 60;
      const slotStartTime = `${String(slotStartHours).padStart(2, '0')}:${String(slotStartMins).padStart(2, '0')}:00`;
      const slotEndTime = this.calculateEndTime(slotStartTime, service.duration_minutes);

      const freeStaff = availableStaffList.filter((staff) => {
        const staffHasClash = existingBookings.some((booking) => {
          if (booking.staff_id !== staff.id) return false;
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
   * Retrieves paginated booking history for a customer with optional salon_id filter.
   */
  public async getCustomerBookings(
    customerId: number,
    options: { salon_id?: number; status?: string; page?: number; limit?: number } = {}
  ): Promise<{ bookings: Booking[]; total: number; page: number; totalPages: number }> {
    const { page, limit, offset } = normalizePagination(options);

    const where: Record<string, unknown> = { customer_id: customerId };
    if (options.status) where.status = options.status;
    if (options.salon_id) where.salon_id = Number(options.salon_id);

    const { rows: bookings, count: total } = await Booking.findAndCountAll({
      where,
      limit,
      offset,
      order: [
        ['booking_date', 'DESC'],
        ['start_time', 'DESC'],
      ],
      include: [
        { model: Salon, as: 'salon', attributes: ['id', 'salon_code', 'salon_name', 'city', 'address'] },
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

  public async getBookingDetails(customerId: number, bookingId: number): Promise<Booking> {
    const booking = await Booking.findOne({
      where: {
        id: bookingId,
        customer_id: customerId,
      },
      include: [
        { model: Salon, as: 'salon', attributes: ['id', 'salon_code', 'salon_name', 'city', 'address'] },
        { model: Service, as: 'service' },
        { model: Staff, as: 'staff' },
      ],
    });

    if (!booking) {
      throw new NotFoundError('Booking record not found');
    }

    return booking;
  }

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
