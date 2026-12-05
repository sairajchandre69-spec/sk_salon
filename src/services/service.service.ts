import { Op } from 'sequelize';
import { Service } from '../models';
import { env } from '../config/env';
import { NotFoundError } from '../utils/errors';

export interface ServiceFilterOptions {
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
   * Retrieves all active services available for customer booking with search and pagination.
   */
  public async getAllServices(options: ServiceFilterOptions = {}): Promise<PaginatedServicesResult> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 10));
    const offset = (page - 1) * limit;

    const whereClause: Record<string, any> = {
      is_active: true,
    };

    // Keyword search across service title and description
    if (options.search && options.search.trim()) {
      const searchTerm = `%${options.search.trim()}%`;
      const likeOp = env.DB_DIALECT === 'postgres' ? Op.iLike : Op.like;
      whereClause[Op.or as unknown as string] = [
        { service_name: { [likeOp]: searchTerm } },
        { description: { [likeOp]: searchTerm } },
      ];
    }

    // Price range filters
    if (options.minPrice !== undefined || options.maxPrice !== undefined) {
      whereClause.price = {};
      if (options.minPrice !== undefined) {
        whereClause.price[Op.gte] = options.minPrice;
      }
      if (options.maxPrice !== undefined) {
        whereClause.price[Op.lte] = options.maxPrice;
      }
    }

    const { rows: services, count: total } = await Service.findAndCountAll({
      where: whereClause,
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
   * Retrieves details of a specific service by ID.
   */
  public async getServiceDetails(id: number): Promise<Service> {
    const service = await Service.findOne({
      where: {
        id,
        is_active: true,
      },
    });

    if (!service) {
      throw new NotFoundError('Service not found or is currently unavailable');
    }

    return service;
  }
}

export default new ServiceService();

