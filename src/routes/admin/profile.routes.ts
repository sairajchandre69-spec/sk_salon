import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminProfileController from '../../controllers/admin-profile.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireAdmin } from '../../plugins/authorize';
import { updateProfileSchema, changePasswordSchema } from '../../schemas/customer.schema';

export const adminProfileRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireAdmin);

  fastify.get('/', adminProfileController.getProfile);
  fastify.put('/', { schema: updateProfileSchema }, adminProfileController.updateProfile);
  fastify.put('/password', { schema: changePasswordSchema }, adminProfileController.changePassword);
};

export default adminProfileRoutes;

