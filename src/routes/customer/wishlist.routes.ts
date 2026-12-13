import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import wishlistController from '../../controllers/wishlist.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireCustomer } from '../../plugins/authorize';
import { addWishlistSchema, wishlistIdParamSchema } from '../../schemas/wishlist.schema';

export const customerWishlistRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireCustomer);

  fastify.post('/', { schema: addWishlistSchema }, wishlistController.addWishlist);
  fastify.get('/', wishlistController.getWishlist);
  fastify.get('/getwhislist', wishlistController.getWishlist);
  fastify.delete('/:serviceId', { schema: wishlistIdParamSchema }, wishlistController.removeWishlist);
};

export default customerWishlistRoutes;
