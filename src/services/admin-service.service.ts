import { Op } from 'sequelize';
import { Service } from '../models';
import { env } from '../config/env';
import { NotFoundError, BadRequestError } from '../utils/errors';

export interface CreateServiceInput {
  service_name: string;
  description: string;
  price: number;
  duration_minutes: number;
  image?: string | null;
  is_active?: boolean;
}

export interface UpdateServiceInput {
  service_name?: string;
  description?: string;
  price?: number;
  duration_minutes?: number;
  image?: string | null;
  is_active?: boolean;
}

export class AdminServiceService {
  /**
   * Creates a new service offering in the catalog.
   */
  public async createService(input: CreateServiceInput): Promise<Service> {
    if (input.price < 0) {
      throw new BadRequestError('Service price cannot be negative');
    }
    if (input.duration_minutes < 5) {
      throw new BadRequestError('Service duration must be at least 5 minutes');
    }

    return Service.create({
      service_name: input.service_name.trim(),
      description: input.description.trim(),
      price: input.price,
      duration_minutes: input.duration_minutes,
      image: input.image || null,
      is_active: input.is_active !== undefined ? input.is_active : true,
    });
  }

  /**
   * Updates an existing service offering.
   */
  public async updateService(id: number, input: UpdateServiceInput): Promise<Service> {
    const service = await Service.findByPk(id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    if (input.price !== undefined) {
      if (input.price < 0) throw new BadRequestError('Price cannot be negative');
      service.price = input.price;
    }

    if (input.duration_minutes !== undefined) {
      if (input.duration_minutes < 5) throw new BadRequestError('Duration must be at least 5 minutes');
      service.duration_minutes = input.duration_minutes;
    }

    if (input.service_name !== undefined) service.service_name = input.service_name.trim();
    if (input.description !== undefined) service.description = input.description.trim();
    if (input.image !== undefined) service.image = input.image;
    if (input.is_active !== undefined) service.is_active = input.is_active;

    await service.save();
    return service;
  }

  /**
   * Deactivates or removes a service offering from the catalog.
   */
  public async deleteService(id: number): Promise<{ message: string }> {
    const service = await Service.findByPk(id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }

    // Soft toggle to preserve historical booking relations
    service.is_active = false;
    await service.save();

    return { message: 'Service successfully deactivated' };
  }

  /**
   * Retrieves all services including inactive ones for administrative oversight.
   */
  public async getAllServices(options: {
    search?: string;
    is_active?: boolean;
    page?: number;
    limit?: number;
  } = {}): Promise<{ services: Service[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 10));
    const offset = (page - 1) * limit;

    const where: Record<string, any> = {};

    if (options.is_active !== undefined) {
      where.is_active = options.is_active;
    }

    if (options.search && options.search.trim()) {
      const searchTerm = `%${options.search.trim()}%`;
      const likeOp = env.DB_DIALECT === 'postgres' ? Op.iLike : Op.like;
      where[Op.or as unknown as string] = [
        { service_name: { [likeOp]: searchTerm } },
        { description: { [likeOp]: searchTerm } },
      ];
    }

    const { rows: services, count: total } = await Service.findAndCountAll({
      where,
      limit,
      offset,
      order: [['id', 'DESC']],
    });

    return {
      services,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Retrieves single service by ID.
   */
  public async getServiceById(id: number): Promise<Service> {
    const service = await Service.findByPk(id);
    if (!service) {
      throw new NotFoundError('Service not found');
    }
    return service;
  }
}

export default new AdminServiceService();

