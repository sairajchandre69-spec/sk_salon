import { Op, Transaction } from 'sequelize';
import sequelize from '../config/database';
import { Booking, Service, Staff, Customer, Salon } from '../models';
import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from '../utils/errors';
import { normalizePagination } from '../utils/pagination';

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
   * Retrieves all bookings strictly belonging to the admin's salon.
   */
  public async getAllBookings(
    salonId: number,
    options: AdminBookingFilterOptions = {}
  ): Promise<{
    bookings: Booking[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const { page, limit, offset } = normalizePagination(options);
    const where: Record<string, unknown> = { salon_id: salonId };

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
   * Retrieves single booking details by ID strictly within the admin's salon.
   */
  public async getBookingById(salonId: number, id: number): Promise<Booking> {
    const booking = await Booking.findOne({
      where: { id, salon_id: salonId },
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email', 'phone', 'profile_image'] },
        { model: Service, as: 'service' },
        { model: Staff, as: 'staff' },
      ],
    });

    if (!booking) {
      throw new NotFoundError('Booking record not found in your salon');
    }

    return booking;
  }

  /**
   * Assigns a staff member from the same salon to a booking with row-level locking.
   */
  public async assignStaff(salonId: number, bookingId: number, staffId: number): Promise<Booking> {
    return sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (t: Transaction) => {
        const booking = await Booking.findOne({
          where: { id: bookingId, salon_id: salonId },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!booking) {
          throw new NotFoundError('Booking record not found in your salon');
        }

        if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
          throw new BadRequestError(`Cannot assign staff to a booking with status: ${booking.status}`);
        }

        const staff = await Staff.findOne({
          where: { id: staffId, salon_id: salonId, is_active: true },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!staff) {
          throw new NotFoundError('Staff member not found in your salon or is currently inactive');
        }

        const clash = await Booking.findOne({
          where: {
            salon_id: salonId,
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
   * Accepts a pending booking within the admin's salon and optionally assigns a staff technician.
   */
  public async acceptBooking(
    salonId: number,
    bookingId: number,
    staffId?: number
  ): Promise<Booking> {
    const salon = await Salon.findByPk(salonId, { attributes: ['id', 'status', 'is_active'] });
    if (!salon || !salon.isOperational()) {
      throw new ForbiddenError('Your salon is currently not approved/active to accept bookings');
    }

    return sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ },
      async (t: Transaction) => {
        const booking = await Booking.findOne({
          where: { id: bookingId, salon_id: salonId },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!booking) {
          throw new NotFoundError('Booking record not found in your salon');
        }

        if (booking.status === 'accepted') {
          return booking;
        }

        if (['cancelled', 'rejected', 'completed'].includes(booking.status)) {
          throw new BadRequestError(`Cannot accept a booking that is ${booking.status}`);
        }

        const targetStaffId = staffId || booking.staff_id;
        if (targetStaffId) {
          const staff = await Staff.findOne({
            where: { id: targetStaffId, salon_id: salonId, is_active: true },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });

          if (!staff) {
            throw new NotFoundError('Target staff member not found in your salon or is inactive');
          }

          const clash = await Booking.findOne({
            where: {
              salon_id: salonId,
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
   * Rejects a booking belonging to the admin's salon.
   */
  public async rejectBooking(
    salonId: number,
    bookingId: number,
    rejectionReason: string
  ): Promise<Booking> {
    if (!rejectionReason || !rejectionReason.trim()) {
      throw new BadRequestError('A rejection reason must be provided');
    }

    const booking = await Booking.findOne({ where: { id: bookingId, salon_id: salonId } });
    if (!booking) {
      throw new NotFoundError('Booking record not found in your salon');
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
   * Marks an accepted booking in the admin's salon as completed.
   */
  public async completeBooking(salonId: number, bookingId: number): Promise<Booking> {
    const booking = await Booking.findOne({ where: { id: bookingId, salon_id: salonId } });
    if (!booking) {
      throw new NotFoundError('Booking record not found in your salon');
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
