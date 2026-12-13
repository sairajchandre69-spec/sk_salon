import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import authController from '../../controllers/auth.controller';
import { registerSchema, loginSchema, refreshSchema, logoutSchema } from '../../schemas/auth.schema';
import { env } from '../../config/env';

export const customerAuthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  const authRateLimit = {
    rateLimit: {
      max: env.AUTH_RATE_LIMIT_MAX,
      timeWindow: env.AUTH_RATE_LIMIT_WINDOW,
    },
  };

  fastify.post('/register', { schema: registerSchema, config: authRateLimit }, authController.register);
  fastify.post('/login', { schema: loginSchema, config: authRateLimit }, authController.login);
  fastify.post('/refresh', { schema: refreshSchema, config: authRateLimit }, authController.refreshToken);
  fastify.post('/logout', { schema: logoutSchema }, authController.logout);
};

export default customerAuthRoutes;
