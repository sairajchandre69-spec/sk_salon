import { Wishlist, Salon, Service } from '../models';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors';
import { normalizePagination } from '../utils/pagination';

export class WishlistService {
  /**
   * Adds a service to the customer's wishlist, scoped to the service's salon.
   */
  public async addWishlist(customerId: number, serviceId: number): Promise<Wishlist> {
    const service = await Service.findOne({
      where: { id: serviceId, is_active: true },
    });

    if (!service) {
      throw new NotFoundError('Service does not exist or is currently inactive');
    }

    const salon = await Salon.findByPk(service.salon_id, {
      attributes: ['id', 'status', 'is_active'],
    });
    if (!salon || !salon.isOperational()) {
      throw new ForbiddenError('Cannot wishlist services from an inactive or unapproved salon');
    }

    const existing = await Wishlist.findOne({
      where: {
        customer_id: customerId,
        service_id: serviceId,
      },
    });

    if (existing) {
      throw new ConflictError('This service is already in your wishlist');
    }

    const entry = await Wishlist.create({
      salon_id: service.salon_id,
      customer_id: customerId,
      service_id: serviceId,
    });

    return (await Wishlist.findByPk(entry.id, {
      include: [
        { model: Salon, as: 'salon', attributes: ['id', 'salon_code', 'salon_name', 'city'] },
        { model: Service, as: 'service' },
      ],
    })) as Wishlist;
  }

  /**
   * Retrieves services in the customer's wishlist, optionally filtered by salon_id.
   */
  public async getWishlist(
    customerId: number,
    options: { salon_id?: number; page?: number; limit?: number } = {}
  ): Promise<{ items: Wishlist[]; total: number; page: number; totalPages: number }> {
    const { page, limit, offset } = normalizePagination(options);

    const where: Record<string, unknown> = { customer_id: customerId };
    if (options.salon_id) {
      where.salon_id = Number(options.salon_id);
    }

    const { rows: items, count: total } = await Wishlist.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [
        { model: Salon, as: 'salon', attributes: ['id', 'salon_code', 'salon_name', 'city'] },
        { model: Service, as: 'service' },
      ],
    });

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  public async removeWishlist(customerId: number, serviceId: number): Promise<{ message: string }> {
    const deletedCount = await Wishlist.destroy({
      where: {
        customer_id: customerId,
        service_id: serviceId,
      },
    });

    if (deletedCount === 0) {
      throw new NotFoundError('Service not found in your wishlist');
    }

    return { message: 'Service successfully removed from wishlist' };
  }
}

export default new WishlistService();
