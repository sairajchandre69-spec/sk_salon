import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminAuthController from '../../controllers/admin-auth.controller';
import { loginSchema, refreshSchema, logoutSchema } from '../../schemas/auth.schema';

export const adminAuthRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.post('/login', { schema: loginSchema }, adminAuthController.login);
  fastify.post('/refresh', { schema: refreshSchema }, adminAuthController.refreshToken);
  fastify.post('/logout', { schema: logoutSchema }, adminAuthController.logout);
};

export default adminAuthRoutes;

