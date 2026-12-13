import { Op, Sequelize, WhereOptions } from 'sequelize';
import sequelize from '../config/database';
import { Admin, Booking, Customer, Service, Staff, Salon } from '../models';
import type { CustomerAttributes } from '../models/Customer';
import {
  SalonStatus,
  SubscriptionPlan,
  SubscriptionStatus,
  slugifySalonName,
} from '../models/Salon';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '../utils/errors';
import { getLikeOperator, normalizePagination } from '../utils/pagination';

export interface CreateSalonInput {
  salon_name: string;
  salon_slug?: string;
  owner_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  logo?: string | null;
  description?: string | null;
  status?: SalonStatus;
  subscription_plan?: SubscriptionPlan;
  subscription_status?: SubscriptionStatus;
  subscription_start_date?: string | null;
  subscription_end_date?: string | null;
}

export interface UpdateSalonInput extends Partial<CreateSalonInput> {
  is_active?: boolean;
}

export interface SalonListFilters {
  search?: string;
  status?: SalonStatus;
  city?: string;
  subscription_plan?: SubscriptionPlan;
  is_active?: boolean | string;
  page?: number;
  limit?: number;
}

export interface CreateOrAssignAdminInput {
  admin_id?: number;
  name?: string;
  email?: string;
  password?: string;
  is_active?: boolean;
}

/**
 * Shared analytics helper used by both Super Admin (per-salon view) and Salon Admin dashboard.
 */
export async function getSalonMetrics(salonId: number): Promise<{
  summary: {
    total_bookings: number;
    today_bookings: number;
    pending_bookings: number;
    accepted_bookings: number;
    completed_bookings: number;
    cancelled_bookings: number;
    rejected_bookings: number;
    total_revenue: number;
  };
  counts: {
    total_customers: number;
    total_staff: number;
    total_services: number;
  };
  recent_bookings: Booking[];
}> {
  const today = new Date().toISOString().split('T')[0];

  const [
    totalBookings,
    todayBookings,
    pendingBookings,
    acceptedBookings,
    completedBookings,
    cancelledBookings,
    rejectedBookings,
  ] = await Promise.all([
    Booking.count({ where: { salon_id: salonId } }),
    Booking.count({ where: { salon_id: salonId, booking_date: today } }),
    Booking.count({ where: { salon_id: salonId, status: 'pending' } }),
    Booking.count({ where: { salon_id: salonId, status: 'accepted' } }),
    Booking.count({ where: { salon_id: salonId, status: 'completed' } }),
    Booking.count({ where: { salon_id: salonId, status: 'cancelled' } }),
    Booking.count({ where: { salon_id: salonId, status: 'rejected' } }),
  ]);

  const bookingCustomerRows = await Booking.findAll({
    where: { salon_id: salonId },
    attributes: [[Sequelize.fn('DISTINCT', Sequelize.col('customer_id')), 'customer_id']],
    raw: true,
  }) as unknown as Array<{ customer_id: number }>;

  const bookedCustomerIds = bookingCustomerRows.map((r) => r.customer_id);

  const customerCountWhere: Record<string | symbol, unknown> = {
    is_active: true,
    [Op.or]: [
      { salon_id: salonId },
      ...(bookedCustomerIds.length > 0 ? [{ id: { [Op.in]: bookedCustomerIds } }] : []),
    ],
  };

  const [totalCustomers, totalStaff, totalServices] = await Promise.all([
    Customer.count({ where: customerCountWhere }),
    Staff.count({ where: { salon_id: salonId, is_active: true } }),
    Service.count({ where: { salon_id: salonId, is_active: true } }),
  ]);

  const completedBookingRecords = await Booking.findAll({
    where: { salon_id: salonId, status: 'completed' },
    include: [{ model: Service, as: 'service', attributes: ['price'] }],
  });

  const totalRevenue = completedBookingRecords.reduce((sum, b) => {
    const price = b.service?.price || 0;
    return sum + Number(price);
  }, 0);

  const recentBookings = await Booking.findAll({
    where: { salon_id: salonId },
    limit: 10,
    order: [['created_at', 'DESC']],
    include: [
      { model: Customer, as: 'customer', attributes: ['id', 'name', 'email', 'phone'] },
      { model: Service, as: 'service', attributes: ['id', 'service_name', 'price', 'duration_minutes'] },
      { model: Staff, as: 'staff', attributes: ['id', 'name', 'specialization'] },
    ],
  });

  return {
    summary: {
      total_bookings: totalBookings,
      today_bookings: todayBookings,
      pending_bookings: pendingBookings,
      accepted_bookings: acceptedBookings,
      completed_bookings: completedBookings,
      cancelled_bookings: cancelledBookings,
      rejected_bookings: rejectedBookings,
      total_revenue: parseFloat(totalRevenue.toFixed(2)),
    },
    counts: {
      total_customers: totalCustomers,
      total_staff: totalStaff,
      total_services: totalServices,
    },
    recent_bookings: recentBookings,
  };
}

/**
 * Shared helper returning paginated customers belonging to or having bookings in a specific salon.
 */
export async function getCustomersForSalon(
  salonId: number,
  options: { search?: string; page?: number; limit?: number } = {}
): Promise<{
  customers: Array<Record<string, unknown>>;
  total: number;
  page: number;
  totalPages: number;
}> {
  const { page, limit, offset } = normalizePagination(options);
  const likeOp = getLikeOperator();

  const bookingCustomerRows = (await Booking.findAll({
    where: { salon_id: salonId },
    attributes: [[Sequelize.fn('DISTINCT', Sequelize.col('customer_id')), 'customer_id']],
    raw: true,
  })) as unknown as Array<{ customer_id: number }>;

  const bookedIds = bookingCustomerRows.map((row) => row.customer_id);

  const salonScopeOr: WhereOptions<CustomerAttributes>[] = [
    { salon_id: salonId },
    ...(bookedIds.length > 0 ? [{ id: { [Op.in]: bookedIds } }] : []),
  ];

  const andClauses: WhereOptions<CustomerAttributes>[] = [{ [Op.or]: salonScopeOr }];
  if (options.search && options.search.trim()) {
    const term = `%${options.search.trim()}%`;
    andClauses.push({
      [Op.or]: [
        { name: { [likeOp]: term } },
        { email: { [likeOp]: term } },
        { phone: { [likeOp]: term } },
      ],
    });
  }

  const { rows, count: total } = await Customer.findAndCountAll({
    where: { [Op.and]: andClauses },
    limit,
    offset,
    order: [['created_at', 'DESC']],
  });

  return {
    customers: rows.map((c) => c.toJSON()),
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

export class SuperAdminSalonService {
  private async generateUniqueSlug(baseName: string, excludeId?: number): Promise<string> {
    const baseSlug = slugifySalonName(baseName);
    let candidate = baseSlug;
    let suffix = 1;

    while (true) {
      const existing = await Salon.findOne({
        where: {
          salon_slug: candidate,
          ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
        },
        attributes: ['id'],
      });
      if (!existing) return candidate;
      suffix += 1;
      candidate = `${baseSlug}-${suffix}`;
    }
  }

  public async getPlatformDashboard(): Promise<{
    salons: {
      total_salons: number;
      active_salons: number;
      approved_salons: number;
      pending_salons: number;
      suspended_salons: number;
      rejected_salons: number;
    };
    platform_counts: {
      total_customers: number;
      total_admins: number;
      total_bookings: number;
      total_revenue: number;
    };
    recent_salons: Salon[];
    recent_bookings: Booking[];
  }> {
    const [
      totalSalons,
      activeSalons,
      approvedSalons,
      pendingSalons,
      suspendedSalons,
      rejectedSalons,
      totalCustomers,
      totalAdmins,
      totalBookings,
    ] = await Promise.all([
      Salon.count(),
      Salon.count({ where: { status: 'approved', is_active: true } }),
      Salon.count({ where: { status: 'approved' } }),
      Salon.count({ where: { status: 'pending' } }),
      Salon.count({ where: { status: 'suspended' } }),
      Salon.count({ where: { status: 'rejected' } }),
      Customer.count(),
      Admin.count({ where: { role: { [Op.ne]: 'super_admin' } } }),
      Booking.count(),
    ]);

    const completedBookings = await Booking.findAll({
      where: { status: 'completed' },
      include: [{ model: Service, as: 'service', attributes: ['price'] }],
    });

    const totalRevenue = completedBookings.reduce((sum, b) => {
      return sum + Number(b.service?.price || 0);
    }, 0);

    const [recentSalons, recentBookings] = await Promise.all([
      Salon.findAll({
        limit: 5,
        order: [['created_at', 'DESC']],
      }),
      Booking.findAll({
        limit: 10,
        order: [['created_at', 'DESC']],
        include: [
          { model: Salon, as: 'salon', attributes: ['id', 'salon_code', 'salon_name'] },
          { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] },
          { model: Service, as: 'service', attributes: ['id', 'service_name', 'price'] },
        ],
      }),
    ]);

    return {
      salons: {
        total_salons: totalSalons,
        active_salons: activeSalons,
        approved_salons: approvedSalons,
        pending_salons: pendingSalons,
        suspended_salons: suspendedSalons,
        rejected_salons: rejectedSalons,
      },
      platform_counts: {
        total_customers: totalCustomers,
        total_admins: totalAdmins,
        total_bookings: totalBookings,
        total_revenue: parseFloat(totalRevenue.toFixed(2)),
      },
      recent_salons: recentSalons,
      recent_bookings: recentBookings,
    };
  }

  public async createSalon(input: CreateSalonInput): Promise<Salon> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existingEmail = await Salon.findOne({ where: { email: normalizedEmail } });
    if (existingEmail) {
      throw new ConflictError('A salon with this email already exists');
    }

    const slugSource = input.salon_slug?.trim() || input.salon_name;
    const salonSlug = await this.generateUniqueSlug(slugSource);

    return sequelize.transaction(async (t) => {
      const status: SalonStatus = input.status || 'pending';
      const isActive = status !== 'suspended' && status !== 'rejected';

      return Salon.create(
        {
          salon_name: input.salon_name.trim(),
          salon_slug: salonSlug,
          owner_name: input.owner_name.trim(),
          email: normalizedEmail,
          phone: input.phone.trim(),
          address: input.address.trim(),
          city: input.city.trim(),
          state: input.state.trim(),
          pincode: input.pincode.trim(),
          logo: input.logo ?? null,
          description: input.description ?? null,
          status,
          is_active: isActive,
          subscription_plan: input.subscription_plan || 'free_trial',
          subscription_status: input.subscription_status || 'trialing',
          subscription_start_date: input.subscription_start_date
            ? new Date(input.subscription_start_date)
            : new Date(),
          subscription_end_date: input.subscription_end_date
            ? new Date(input.subscription_end_date)
            : null,
        },
        { transaction: t }
      );
    });
  }

  public async getAllSalons(filters: SalonListFilters = {}): Promise<{
    salons: Salon[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const { page, limit, offset } = normalizePagination(filters);
    const likeOp = getLikeOperator();
    const where: Record<string | symbol, unknown> = {};

    if (filters.status) where.status = filters.status;
    if (filters.subscription_plan) where.subscription_plan = filters.subscription_plan;
    if (filters.city && filters.city.trim()) {
      where.city = { [likeOp]: `%${filters.city.trim()}%` };
    }
    if (filters.is_active !== undefined && filters.is_active !== '') {
      where.is_active = filters.is_active === true || filters.is_active === 'true';
    }
    if (filters.search && filters.search.trim()) {
      const term = `%${filters.search.trim()}%`;
      where[Op.or] = [
        { salon_name: { [likeOp]: term } },
        { salon_code: { [likeOp]: term } },
        { owner_name: { [likeOp]: term } },
        { email: { [likeOp]: term } },
        { city: { [likeOp]: term } },
      ];
    }

    const { rows: salons, count: total } = await Salon.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
    });

    return {
      salons,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  public async getSalonById(salonId: number): Promise<{
    salon: Salon;
    admins: Array<Record<string, unknown>>;
    stats: Awaited<ReturnType<typeof getSalonMetrics>>;
  }> {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }

    const [admins, stats] = await Promise.all([
      Admin.findAll({
        where: { salon_id: salonId },
        order: [['created_at', 'DESC']],
      }),
      getSalonMetrics(salonId),
    ]);

    return {
      salon,
      admins: admins.map((a) => a.toJSON()),
      stats,
    };
  }

  public async updateSalon(salonId: number, input: UpdateSalonInput): Promise<Salon> {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }

    if (input.email && input.email.trim().toLowerCase() !== salon.email) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await Salon.findOne({
        where: { email: normalizedEmail, id: { [Op.ne]: salonId } },
      });
      if (existing) {
        throw new ConflictError('Another salon already uses this email address');
      }
      salon.email = normalizedEmail;
    }

    if (input.salon_slug) {
      salon.salon_slug = await this.generateUniqueSlug(input.salon_slug, salonId);
    }

    if (input.salon_name !== undefined) salon.salon_name = input.salon_name.trim();
    if (input.owner_name !== undefined) salon.owner_name = input.owner_name.trim();
    if (input.phone !== undefined) salon.phone = input.phone.trim();
    if (input.address !== undefined) salon.address = input.address.trim();
    if (input.city !== undefined) salon.city = input.city.trim();
    if (input.state !== undefined) salon.state = input.state.trim();
    if (input.pincode !== undefined) salon.pincode = input.pincode.trim();
    if (input.logo !== undefined) salon.logo = input.logo;
    if (input.description !== undefined) salon.description = input.description;
    if (input.status !== undefined) salon.status = input.status;
    if (input.is_active !== undefined) salon.is_active = input.is_active;
    if (input.subscription_plan !== undefined) salon.subscription_plan = input.subscription_plan;
    if (input.subscription_status !== undefined) salon.subscription_status = input.subscription_status;
    if (input.subscription_start_date !== undefined) {
      salon.subscription_start_date = input.subscription_start_date
        ? new Date(input.subscription_start_date)
        : null;
    }
    if (input.subscription_end_date !== undefined) {
      salon.subscription_end_date = input.subscription_end_date
        ? new Date(input.subscription_end_date)
        : null;
    }

    await salon.save();
    return salon;
  }

  public async setSalonStatus(
    salonId: number,
    action: 'approve' | 'reject' | 'suspend' | 'activate',
    rejectionReason?: string
  ): Promise<Salon> {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }

    switch (action) {
      case 'approve':
      case 'activate':
        salon.status = 'approved';
        salon.is_active = true;
        salon.rejection_reason = null;
        break;
      case 'reject':
        salon.status = 'rejected';
        salon.is_active = false;
        salon.rejection_reason = rejectionReason?.trim() || 'Rejected by platform administrator';
        break;
      case 'suspend':
        salon.status = 'suspended';
        salon.is_active = false;
        break;
    }

    await salon.save();
    return salon;
  }

  public async deactivateSalon(salonId: number): Promise<{ message: string; salon: Salon }> {
    const salon = await this.setSalonStatus(salonId, 'suspend');
    return {
      message: `Salon ${salon.salon_code} has been safely deactivated`,
      salon,
    };
  }

  public async createOrAssignSalonAdmin(
    salonId: number,
    input: CreateOrAssignAdminInput
  ): Promise<Record<string, unknown>> {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }

    return sequelize.transaction(async (t) => {
      if (input.admin_id) {
        const existingAdmin = await Admin.findByPk(input.admin_id, { transaction: t });
        if (!existingAdmin) {
          throw new NotFoundError('Admin user not found');
        }
        if (existingAdmin.role === 'super_admin') {
          throw new BadRequestError('Cannot assign a Super Admin as a Salon Admin');
        }
        existingAdmin.salon_id = salonId;
        existingAdmin.role = 'salon_admin';
        if (input.is_active !== undefined) {
          existingAdmin.is_active = input.is_active;
        }
        await existingAdmin.save({ transaction: t });
        return existingAdmin.toJSON();
      }

      if (!input.name || !input.email || !input.password) {
        throw new BadRequestError(
          'Provide admin_id to assign an existing admin, or name, email, and password to create a new Salon Admin'
        );
      }

      const normalizedEmail = input.email.trim().toLowerCase();
      const duplicate = await Admin.findOne({
        where: { email: normalizedEmail },
        transaction: t,
      });
      if (duplicate) {
        throw new ConflictError('An admin account with this email already exists');
      }

      const createdAdmin = await Admin.create(
        {
          salon_id: salonId,
          name: input.name.trim(),
          email: normalizedEmail,
          password: input.password,
          role: 'salon_admin',
          is_active: input.is_active !== undefined ? input.is_active : true,
        },
        { transaction: t }
      );

      return createdAdmin.toJSON();
    });
  }

  public async getSalonAdmins(salonId: number): Promise<Array<Record<string, unknown>>> {
    const salon = await Salon.findByPk(salonId, { attributes: ['id'] });
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }

    const admins = await Admin.findAll({
      where: { salon_id: salonId },
      order: [['created_at', 'DESC']],
    });
    return admins.map((a) => a.toJSON());
  }

  public async getSalonCustomers(
    salonId: number,
    options: { search?: string; page?: number; limit?: number } = {}
  ) {
    const salon = await Salon.findByPk(salonId, { attributes: ['id'] });
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }
    return getCustomersForSalon(salonId, options);
  }

  public async getSalonBookings(
    salonId: number,
    options: { date?: string; status?: string; page?: number; limit?: number } = {}
  ): Promise<{ bookings: Booking[]; total: number; page: number; totalPages: number }> {
    const salon = await Salon.findByPk(salonId, { attributes: ['id'] });
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }

    const { page, limit, offset } = normalizePagination(options);
    const where: Record<string, unknown> = { salon_id: salonId };
    if (options.date) where.booking_date = options.date;
    if (options.status) where.status = options.status;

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

  public async getSalonStats(salonId: number) {
    const salon = await Salon.findByPk(salonId);
    if (!salon) {
      throw new NotFoundError('Salon not found');
    }
    const metrics = await getSalonMetrics(salonId);
    return {
      salon: {
        id: salon.id,
        salon_code: salon.salon_code,
        salon_name: salon.salon_name,
        status: salon.status,
        subscription_plan: salon.subscription_plan,
        subscription_status: salon.subscription_status,
      },
      ...metrics,
    };
  }
}

export default new SuperAdminSalonService();
