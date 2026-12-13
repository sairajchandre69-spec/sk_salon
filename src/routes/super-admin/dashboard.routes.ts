import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import superAdminSalonController from '../../controllers/super-admin-salon.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSuperAdmin } from '../../plugins/authorize';

export const superAdminDashboardRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSuperAdmin);

  fastify.get('/', superAdminSalonController.getDashboard);
};

export default superAdminDashboardRoutes;
