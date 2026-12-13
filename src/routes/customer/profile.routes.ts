import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import customerProfileController from '../../controllers/customer-profile.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireCustomer } from '../../plugins/authorize';
import { updateProfileSchema, changePasswordSchema } from '../../schemas/customer.schema';

export const customerProfileRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireCustomer);

  fastify.get('/', customerProfileController.getProfile);
  fastify.put('/', { schema: updateProfileSchema }, customerProfileController.updateProfile);
  fastify.put('/update', { schema: updateProfileSchema }, customerProfileController.updateProfile);
  fastify.put('/password', { schema: changePasswordSchema }, customerProfileController.changePassword);
};

export default customerProfileRoutes;
