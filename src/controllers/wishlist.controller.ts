import { FastifyRequest, FastifyReply } from 'fastify';
import wishlistService from '../services/wishlist.service';
import { ResponseUtil } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export interface WishlistQuery {
  salon_id?: number;
  page?: number;
  limit?: number;
}

export class WishlistController {
  /**
   * Adds a service to the customer's wishlist.
   */
  public async addWishlist(
    request: FastifyRequest<{ Body: { service_id: number } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const serviceId = Number(request.body.service_id);
      const item = await wishlistService.addWishlist(request.user.id, serviceId);
      return ResponseUtil.success(reply, item, 'Service added to wishlist successfully', 201);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to add service to wishlist', statusCode);
    }
  }

  /**
   * Retrieves all services in the customer's wishlist.
   */
  public async getWishlist(
    request: FastifyRequest<{ Querystring: WishlistQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const result = await wishlistService.getWishlist(request.user.id, request.query);
      return ResponseUtil.success(reply, result, 'Wishlist retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve wishlist', statusCode);
    }
  }

  /**
   * Removes a service from the customer's wishlist.
   */
  public async removeWishlist(
    request: FastifyRequest<{ Params: { serviceId: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const serviceId = parseInt(request.params.serviceId, 10);
      const result = await wishlistService.removeWishlist(request.user.id, serviceId);
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to remove service from wishlist', statusCode);
    }
  }
}

export default new WishlistController();

