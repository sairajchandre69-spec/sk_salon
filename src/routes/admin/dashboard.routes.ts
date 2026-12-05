import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import dashboardController from '../../controllers/dashboard.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireAdmin } from '../../plugins/authorize';

export const adminDashboardRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireAdmin);

  fastify.get('/', dashboardController.getDashboardMetrics);
};

export default adminDashboardRoutes;

