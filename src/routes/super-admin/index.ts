import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import superAdminAuthRoutes from './auth.routes';
import superAdminDashboardRoutes from './dashboard.routes';
import superAdminProfileRoutes from './profile.routes';
import superAdminSalonRoutes from './salon.routes';

export const superAdminRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.register(superAdminAuthRoutes, { prefix: '/auth' });
  fastify.register(superAdminDashboardRoutes, { prefix: '/dashboard' });
  fastify.register(superAdminProfileRoutes, { prefix: '/profile' });
  fastify.register(superAdminSalonRoutes, { prefix: '/salons' });
};

export default superAdminRoutes;
