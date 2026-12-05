import { Op } from 'sequelize';
import { Staff, Booking, Service, Customer } from '../models';
import { env } from '../config/env';
import { NotFoundError, ConflictError } from '../utils/errors';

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
   * Registers a new staff technician in the system.
   */
  public async createStaff(input: CreateStaffInput): Promise<Staff> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await Staff.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictError('A staff member with this email already exists');
    }

    return Staff.create({
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      specialization: input.specialization.trim(),
      is_active: input.is_active !== undefined ? input.is_active : true,
    });
  }

  /**
   * Updates an existing staff member's profile or specialization.
   */
  public async updateStaff(id: number, input: UpdateStaffInput): Promise<Staff> {
    const staff = await Staff.findByPk(id);
    if (!staff) {
      throw new NotFoundError('Staff member not found');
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
   * Deactivates a staff member so they are no longer eligible for new booking slots.
   */
  public async deleteStaff(id: number): Promise<{ message: string }> {
    const staff = await Staff.findByPk(id);
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }

    staff.is_active = false;
    await staff.save();

    return { message: 'Staff member deactivated successfully' };
  }

  /**
   * Retrieves all staff members with optional filtering and pagination.
   */
  public async getAllStaff(options: {
    search?: string;
    specialization?: string;
    is_active?: boolean;
    page?: number;
    limit?: number;
  } = {}): Promise<{ staff: Staff[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 10));
    const offset = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (options.is_active !== undefined) {
      where.is_active = options.is_active;
    }

    const likeOp = env.DB_DIALECT === 'postgres' ? Op.iLike : Op.like;

    if (options.specialization) {
      where.specialization = { [likeOp]: `%${options.specialization.trim()}%` };
    }

    if (options.search && options.search.trim()) {
      const searchTerm = `%${options.search.trim()}%`;
      where[Op.or as unknown as string] = [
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
   * Retrieves single staff member by ID.
   */
  public async getStaffById(id: number): Promise<Staff> {
    const staff = await Staff.findByPk(id);
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }
    return staff;
  }

  /**
   * Retrieves daily appointment schedule for a specific staff member.
   */
  public async getStaffSchedule(staffId: number, date: string): Promise<Booking[]> {
    const staff = await Staff.findByPk(staffId);
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }

    return Booking.findAll({
      where: {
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

