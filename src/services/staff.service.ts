import { Op } from 'sequelize';
import { Staff, Booking, Service, Customer } from '../models';
import { NotFoundError, ConflictError } from '../utils/errors';
import { getLikeOperator, normalizePagination } from '../utils/pagination';

export interface CreateStaffInput {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  is_active?: boolean;
}

export interface UpdateStaffInput {
  name?: string;
  email?: string;
  phone?: string;
  specialization?: string;
  is_active?: boolean;
}

export class StaffService {
  /**
   * Registers a new staff technician scoped to the admin's salon.
   */
  public async createStaff(salonId: number, input: CreateStaffInput): Promise<Staff> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await Staff.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictError('A staff member with this email already exists');
    }

    return Staff.create({
      salon_id: salonId,
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      specialization: input.specialization.trim(),
      is_active: input.is_active !== undefined ? input.is_active : true,
    });
  }

  /**
   * Updates an existing staff member belonging to the admin's salon.
   */
  public async updateStaff(salonId: number, id: number, input: UpdateStaffInput): Promise<Staff> {
    const staff = await Staff.findOne({ where: { id, salon_id: salonId } });
    if (!staff) {
      throw new NotFoundError('Staff member not found in your salon');
    }

    if (input.email && input.email.trim().toLowerCase() !== staff.email) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await Staff.findOne({ where: { email: normalizedEmail } });
      if (existing) {
        throw new ConflictError('Email is already registered to another staff member');
      }
      staff.email = normalizedEmail;
    }

    if (input.name) staff.name = input.name.trim();
    if (input.phone) staff.phone = input.phone.trim();
    if (input.specialization) staff.specialization = input.specialization.trim();
    if (input.is_active !== undefined) staff.is_active = input.is_active;

    await staff.save();
    return staff;
  }

  /**
   * Deactivates a staff member belonging to the admin's salon.
   */
  public async deleteStaff(salonId: number, id: number): Promise<{ message: string }> {
    const staff = await Staff.findOne({ where: { id, salon_id: salonId } });
    if (!staff) {
      throw new NotFoundError('Staff member not found in your salon');
    }

    staff.is_active = false;
    await staff.save();

    return { message: 'Staff member deactivated successfully' };
  }

  /**
   * Retrieves all staff members for the admin's salon with optional filtering and pagination.
   */
  public async getAllStaff(
    salonId: number,
    options: {
      search?: string;
      specialization?: string;
      is_active?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ staff: Staff[]; total: number; page: number; totalPages: number }> {
    const { page, limit, offset } = normalizePagination(options);
    const where: Record<string | symbol, unknown> = { salon_id: salonId };

    if (options.is_active !== undefined) {
      where.is_active = options.is_active;
    }

    const likeOp = getLikeOperator();

    if (options.specialization) {
      where.specialization = { [likeOp]: `%${options.specialization.trim()}%` };
    }

    if (options.search && options.search.trim()) {
      const searchTerm = `%${options.search.trim()}%`;
      where[Op.or] = [
        { name: { [likeOp]: searchTerm } },
        { email: { [likeOp]: searchTerm } },
        { phone: { [likeOp]: searchTerm } },
      ];
    }

    const { rows: staff, count: total } = await Staff.findAndCountAll({
      where,
      limit,
      offset,
      order: [['name', 'ASC']],
    });

    return {
      staff,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves single staff member by ID scoped to the admin's salon.
   */
  public async getStaffById(salonId: number, id: number): Promise<Staff> {
    const staff = await Staff.findOne({ where: { id, salon_id: salonId } });
    if (!staff) {
      throw new NotFoundError('Staff member not found in your salon');
    }
    return staff;
  }

  /**
   * Retrieves daily appointment schedule for a specific staff member in the admin's salon.
   */
  public async getStaffSchedule(salonId: number, staffId: number, date: string): Promise<Booking[]> {
    const staff = await Staff.findOne({ where: { id: staffId, salon_id: salonId } });
    if (!staff) {
      throw new NotFoundError('Staff member not found in your salon');
    }

    return Booking.findAll({
      where: {
        salon_id: salonId,
        staff_id: staffId,
        booking_date: date,
        status: { [Op.in]: ['pending', 'accepted', 'completed'] },
      },
      order: [['start_time', 'ASC']],
      include: [
        { model: Service, as: 'service' },
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
      ],
    });
  }
}

export default new StaffService();
