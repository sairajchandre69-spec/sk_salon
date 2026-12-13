import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import superAdminAuthController from '../../controllers/super-admin-auth.controller';
import { loginSchema, refreshSchema, logoutSchema } from '../../schemas/auth.schema';
import { env } from '../../config/env';

export const superAdminAuthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  const authRateLimit = {
    rateLimit: {
      max: env.AUTH_RATE_LIMIT_MAX,
      timeWindow: env.AUTH_RATE_LIMIT_WINDOW,
    },
  };

  fastify.post('/login', { schema: loginSchema, config: authRateLimit }, superAdminAuthController.login);
  fastify.post('/refresh', { schema: refreshSchema, config: authRateLimit }, superAdminAuthController.refreshToken);
  fastify.post('/logout', { schema: logoutSchema }, superAdminAuthController.logout);
};

export default superAdminAuthRoutes;
