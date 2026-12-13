import { Op } from 'sequelize';
import { Salon, Service, Staff } from '../models';
import { NotFoundError } from '../utils/errors';
import { getLikeOperator, normalizePagination } from '../utils/pagination';

export class CustomerSalonService {
  /**
   * Lists only approved & active salons for customers to browse and select.
   */
  public async getActiveSalons(options: {
    search?: string;
    city?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{ salons: Salon[]; total: number; page: number; totalPages: number }> {
    const { page, limit, offset } = normalizePagination(options);
    const likeOp = getLikeOperator();

    const where: Record<string | symbol, unknown> = {
      status: 'approved',
      is_active: true,
    };

    if (options.city && options.city.trim()) {
      where.city = { [likeOp]: `%${options.city.trim()}%` };
    }

    if (options.search && options.search.trim()) {
      const term = `%${options.search.trim()}%`;
      where[Op.or] = [
        { salon_name: { [likeOp]: term } },
        { salon_code: { [likeOp]: term } },
        { city: { [likeOp]: term } },
        { address: { [likeOp]: term } },
      ];
    }

    const { rows: salons, count: total } = await Salon.findAndCountAll({
      where,
      limit,
      offset,
      attributes: [
        'id',
        'salon_code',
        'salon_name',
        'salon_slug',
        'owner_name',
        'phone',
        'address',
        'city',
        'state',
        'pincode',
        'logo',
        'description',
        'status',
      ],
      order: [['salon_name', 'ASC']],
    });

    return {
      salons,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves active salon details along with its active services and staff.
   */
  public async getSalonDetails(salonId: number): Promise<{
    salon: Salon;
    services: Service[];
    staff: Staff[];
  }> {
    const salon = await Salon.findOne({
      where: {
        id: salonId,
        status: 'approved',
        is_active: true,
      },
      attributes: [
        'id',
        'salon_code',
        'salon_name',
        'salon_slug',
        'owner_name',
        'phone',
        'address',
        'city',
        'state',
        'pincode',
        'logo',
        'description',
        'status',
      ],
    });

    if (!salon) {
      throw new NotFoundError('Salon not found or is currently unavailable');
    }

    const [services, staff] = await Promise.all([
      Service.findAll({
        where: { salon_id: salonId, is_active: true },
        order: [['service_name', 'ASC']],
      }),
      Staff.findAll({
        where: { salon_id: salonId, is_active: true },
        attributes: ['id', 'salon_id', 'name', 'specialization', 'is_active'],
        order: [['name', 'ASC']],
      }),
    ]);

    return { salon, services, staff };
  }

  public async getSalonServices(
    salonId: number,
    options: { search?: string; page?: number; limit?: number } = {}
  ): Promise<{ services: Service[]; total: number; page: number; totalPages: number }> {
    const salon = await Salon.findOne({
      where: { id: salonId, status: 'approved', is_active: true },
      attributes: ['id'],
    });
    if (!salon) {
      throw new NotFoundError('Salon not found or is currently unavailable');
    }

    const { page, limit, offset } = normalizePagination(options);
    const where: Record<string | symbol, unknown> = { salon_id: salonId, is_active: true };

    if (options.search && options.search.trim()) {
      const term = `%${options.search.trim()}%`;
      const likeOp = getLikeOperator();
      where[Op.or] = [
        { service_name: { [likeOp]: term } },
        { description: { [likeOp]: term } },
      ];
    }

    const { rows: services, count: total } = await Service.findAndCountAll({
      where,
      limit,
      offset,
      order: [['service_name', 'ASC']],
    });

    return {
      services,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  public async getSalonStaff(
    salonId: number,
    options: { page?: number; limit?: number } = {}
  ): Promise<{ staff: Staff[]; total: number; page: number; totalPages: number }> {
    const salon = await Salon.findOne({
      where: { id: salonId, status: 'approved', is_active: true },
      attributes: ['id'],
    });
    if (!salon) {
      throw new NotFoundError('Salon not found or is currently unavailable');
    }

    const { page, limit, offset } = normalizePagination(options);
    const { rows: staff, count: total } = await Staff.findAndCountAll({
      where: { salon_id: salonId, is_active: true },
      attributes: ['id', 'salon_id', 'name', 'specialization', 'is_active'],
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
}

export default new CustomerSalonService();
