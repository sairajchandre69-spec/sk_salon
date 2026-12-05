import { Wishlist, Service } from '../models';
import { NotFoundError, ConflictError } from '../utils/errors';

export class WishlistService {
  /**
   * Adds a service to the customer's wishlist.
   */
  public async addWishlist(customerId: number, serviceId: number): Promise<Wishlist> {
    // 1. Verify service exists and is active
    const service = await Service.findOne({
      where: { id: serviceId, is_active: true },
    });

    if (!service) {
      throw new NotFoundError('Service does not exist or is currently inactive');
    }

    // 2. Check if already bookmarked
    const existing = await Wishlist.findOne({
      where: {
        customer_id: customerId,
        service_id: serviceId,
      },
    });

    if (existing) {
      throw new ConflictError('This service is already in your wishlist');
    }

    // 3. Create wishlist entry
    const entry = await Wishlist.create({
      customer_id: customerId,
      service_id: serviceId,
    });

    return (await Wishlist.findByPk(entry.id, {
      include: [{ model: Service, as: 'service' }],
    })) as Wishlist;
  }

  /**
   * Retrieves all services in the customer's wishlist.
   */
  public async getWishlist(
    customerId: number,
    options: { page?: number; limit?: number } = {}
  ): Promise<{ items: Wishlist[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.max(1, Math.min(100, options.limit || 10));
    const offset = (page - 1) * limit;

    const { rows: items, count: total } = await Wishlist.findAndCountAll({
      where: { customer_id: customerId },
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [
        {
          model: Service,
          as: 'service',
        },
      ],
    });

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Removes a service from the customer's wishlist.
   */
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

