import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import authController from '../../controllers/auth.controller';
import { registerSchema, loginSchema, refreshSchema, logoutSchema } from '../../schemas/auth.schema';

export const customerAuthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.post('/register', { schema: registerSchema }, authController.register);
  fastify.post('/login', { schema: loginSchema }, authController.login);
  fastify.post('/refresh', { schema: refreshSchema }, authController.refreshToken);
  fastify.post('/logout', { schema: logoutSchema }, authController.logout);
};

export default customerAuthRoutes;

