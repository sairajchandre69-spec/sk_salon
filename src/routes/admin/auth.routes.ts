import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminAuthController from '../../controllers/admin-auth.controller';
import { loginSchema, refreshSchema, logoutSchema } from '../../schemas/auth.schema';
import { env } from '../../config/env';

export const adminAuthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  const authRateLimit = {
    rateLimit: {
      max: env.AUTH_RATE_LIMIT_MAX,
      timeWindow: env.AUTH_RATE_LIMIT_WINDOW,
    },
  };

  fastify.post('/login', { schema: loginSchema, config: authRateLimit }, adminAuthController.login);
  fastify.post('/refresh', { schema: refreshSchema, config: authRateLimit }, adminAuthController.refreshToken);
  fastify.post('/logout', { schema: logoutSchema }, adminAuthController.logout);
};

export default adminAuthRoutes;
