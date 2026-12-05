import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminServiceController from '../../controllers/admin-service.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireAdmin } from '../../plugins/authorize';
import { createServiceSchema, updateServiceSchema } from '../../schemas/service.schema';

export const adminServiceRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireAdmin);

  fastify.get('/', adminServiceController.getAllServices);
  fastify.post('/add', { schema: createServiceSchema }, adminServiceController.createService);
  fastify.put('/:id', { schema: updateServiceSchema }, adminServiceController.updateService);
  fastify.delete('/:id', adminServiceController.deleteService);
};

export default adminServiceRoutes;

