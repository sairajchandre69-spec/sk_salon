import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminSalonController from '../../controllers/admin-salon.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSalonAdmin, requireSalonAccess } from '../../plugins/authorize';

export const adminCustomerRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSalonAdmin);
  fastify.addHook('preHandler', requireSalonAccess());

  fastify.get('/', adminSalonController.getOwnCustomers);
  fastify.get('/:id', adminSalonController.getOwnCustomerById);
};

export default adminCustomerRoutes;
