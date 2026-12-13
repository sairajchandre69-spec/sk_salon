import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminProfileController from '../../controllers/admin-profile.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSuperAdmin } from '../../plugins/authorize';
import { updateProfileSchema, changePasswordSchema } from '../../schemas/customer.schema';

export const superAdminProfileRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSuperAdmin);

  fastify.get('/', adminProfileController.getProfile);
  fastify.put('/', { schema: updateProfileSchema }, adminProfileController.updateProfile);
  fastify.put('/password', { schema: changePasswordSchema }, adminProfileController.changePassword);
};

export default superAdminProfileRoutes;
