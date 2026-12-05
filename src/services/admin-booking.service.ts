import { Op, Transaction } from 'sequelize';
import sequelize from '../config/database';
import { Booking, Service, Staff, Customer } from '../models';
import { NotFoundError, BadRequestError, ConflictError } from '../utils/errors';

export interface AdminBookingFilterOptions {
  date?: string;
  status?: string;
  staff_id?: number;
  customer_id?: number;
  page?: number;
  limit?: number;
}

export class AdminBookingService {
  /**
   * Retrieves all bookings with rich filtering (by date, status, staff, customer) and pagination.
   */
  public async getAllBookings(options: AdminBookingFilterOptions = {}): Promise<{
    bookings: Booking[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 10));
    const offset = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (options.date) where.booking_date = options.date;
    if (options.status) where.status = options.status;
    if (options.staff_id) where.staff_id = options.staff_id;
    if (options.customer_id) where.customer_id = options.customer_id;

    const { rows: bookings, count: total } = await Booking.findAndCountAll({
      where,
      limit,
      offset,
      order: [
        ['booking_date', 'DESC'],
        ['start_time', 'DESC'],
      ],
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email', 'phone'] },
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
   * Retrieves single booking details by ID.
   */
  public async getBookingById(id: number): Promise<Booking> {
    const booking = await Booking.findByPk(id, {
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email', 'phone', 'profile_image'] },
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
   * Assigns a staff member to an existing booking with ACID transaction and row locking to prevent schedule overlaps.
   */
  public async assignStaff(bookingId: number, staffId: number): Promise<Booking> {
    return sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (t: Transaction) => {
        // 1. Lock and load booking row
        const booking = await Booking.findByPk(bookingId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!booking) {
          throw new NotFoundError('Booking record not found');
        }

        if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
          throw new BadRequestError(`Cannot assign staff to a booking with status: ${booking.status}`);
        }

        // 2. Lock and load staff row
        const staff = await Staff.findOne({
          where: { id: staffId, is_active: true },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!staff) {
          throw new NotFoundError('Staff member not found or is currently inactive');
        }

        // 3. Verify no schedule clash for this staff member
        const clash = await Booking.findOne({
          where: {
            staff_id: staffId,
            booking_date: booking.booking_date,
            id: { [Op.ne]: booking.id },
            status: { [Op.in]: ['pending', 'accepted'] },
            [Op.and]: [
              { start_time: { [Op.lt]: booking.end_time } },
              { end_time: { [Op.gt]: booking.start_time } },
            ],
          },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (clash) {
          throw new ConflictError(
            `Staff member ${staff.name} is already booked from ${clash.start_time} to ${clash.end_time} on ${booking.booking_date}`
          );
        }

        booking.staff_id = staffId;
        await booking.save({ transaction: t });

        return (await Booking.findByPk(booking.id, {
          include: [
            { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
            { model: Service, as: 'service' },
            { model: Staff, as: 'staff' },
          ],
          transaction: t,
        })) as Booking;
      }
    );
  }

  /**
   * Accepts a pending booking and optionally assigns a staff technician.
   */
  public async acceptBooking(bookingId: number, staffId?: number): Promise<Booking> {
    return sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (t: Transaction) => {
        const booking = await Booking.findByPk(bookingId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!booking) {
          throw new NotFoundError('Booking record not found');
        }

        if (booking.status === 'accepted') {
          return booking;
        }

        if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
          throw new BadRequestError(`Cannot accept a booking that is ${booking.status}`);
        }

        // If staffId provided or already assigned, verify availability
        const targetStaffId = staffId || booking.staff_id;
        if (targetStaffId) {
          const staff = await Staff.findOne({
            where: { id: targetStaffId, is_active: true },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          if (!staff) {
            throw new NotFoundError('Target staff member not found or is inactive');
          }

          const clash = await Booking.findOne({
            where: {
              staff_id: targetStaffId,
              booking_date: booking.booking_date,
              id: { [Op.ne]: booking.id },
              status: { [Op.in]: ['pending', 'accepted'] },
              [Op.and]: [
                { start_time: { [Op.lt]: booking.end_time } },
                { end_time: { [Op.gt]: booking.start_time } },
              ],
            },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          if (clash) {
            throw new ConflictError(
              `Staff member ${staff.name} is already booked from ${clash.start_time} to ${clash.end_time}`
            );
          }

          booking.staff_id = targetStaffId;
        }

        booking.status = 'accepted';
        booking.rejection_reason = null;
        await booking.save({ transaction: t });

        return (await Booking.findByPk(booking.id, {
          include: [
            { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
            { model: Service, as: 'service' },
            { model: Staff, as: 'staff' },
          ],
          transaction: t,
        })) as Booking;
      }
    );
  }

  /**
   * Rejects a booking with an administrative reason.
   */
  public async rejectBooking(bookingId: number, rejectionReason: string): Promise<Booking> {
    if (!rejectionReason || !rejectionReason.trim()) {
      throw new BadRequestError('A rejection reason must be provided');
    }

    const booking = await Booking.findByPk(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking record not found');
    }

    if (['completed', 'cancelled'].includes(booking.status)) {
      throw new BadRequestError(`Cannot reject a booking with status: ${booking.status}`);
    }

    booking.status = 'rejected';
    booking.rejection_reason = rejectionReason.trim();
    await booking.save();

    return booking;
  }

  /**
   * Marks an accepted booking as completed once service delivery concludes.
   */
  public async completeBooking(bookingId: number): Promise<Booking> {
    const booking = await Booking.findByPk(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking record not found');
    }

    if (booking.status !== 'accepted') {
      throw new BadRequestError('Only accepted bookings can be marked as completed');
    }

    booking.status = 'completed';
    await booking.save();

    return booking;
  }
}

export default new AdminBookingService();

