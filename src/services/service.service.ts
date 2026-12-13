import { Op } from 'sequelize';
import { Salon, Service } from '../models';
import { NotFoundError } from '../utils/errors';
import { getLikeOperator, normalizePagination } from '../utils/pagination';

export interface ServiceFilterOptions {
  salon_id?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export interface PaginatedServicesResult {
  services: Service[];
  total: number;
  page: number;
  totalPages: number;
}

export class ServiceService {
  /**
   * Retrieves active services from approved/active salons with optional salon_id, search, and price filters.
   */
  public async getAllServices(options: ServiceFilterOptions = {}): Promise<PaginatedServicesResult> {
    const { page, limit, offset } = normalizePagination(options);

    const whereClause: Record<string | symbol, unknown> = {
      is_active: true,
    };

    if (options.salon_id) {
      whereClause.salon_id = Number(options.salon_id);
    }

    if (options.search && options.search.trim()) {
      const searchTerm = `%${options.search.trim()}%`;
      const likeOp = getLikeOperator();
      whereClause[Op.or] = [
        { service_name: { [likeOp]: searchTerm } },
        { description: { [likeOp]: searchTerm } },
      ];
    }

    if (options.minPrice !== undefined || options.maxPrice !== undefined) {
      const priceFilter: Record<symbol, number> = {};
      if (options.minPrice !== undefined) {
        priceFilter[Op.gte] = Number(options.minPrice);
      }
      if (options.maxPrice !== undefined) {
        priceFilter[Op.lte] = Number(options.maxPrice);
      }
      whereClause.price = priceFilter;
    }

    const { rows: services, count: total } = await Service.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: Salon,
          as: 'salon',
          where: { status: 'approved', is_active: true },
          attributes: ['id', 'salon_code', 'salon_name', 'city'],
        },
      ],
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

  /**
   * Retrieves details of a specific active service from an approved/active salon.
   */
  public async getServiceDetails(id: number): Promise<Service> {
    const service = await Service.findOne({
      where: {
        id,
        is_active: true,
      },
      include: [
        {
          model: Salon,
          as: 'salon',
          where: { status: 'approved', is_active: true },
          attributes: ['id', 'salon_code', 'salon_name', 'city', 'address'],
        },
      ],
    });

    if (!service) {
      throw new NotFoundError('Service not found or is currently unavailable');
    }

    return service;
  }
}

export default new ServiceService();
