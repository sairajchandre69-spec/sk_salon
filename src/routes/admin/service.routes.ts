import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminServiceController from '../../controllers/admin-service.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSalonAdmin, requireSalonAccess } from '../../plugins/authorize';
import { createServiceSchema, updateServiceSchema } from '../../schemas/service.schema';

export const adminServiceRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSalonAdmin);
  fastify.addHook('preHandler', requireSalonAccess());

  fastify.get('/', adminServiceController.getAllServices);
  fastify.get('/:id', adminServiceController.getServiceById);
  fastify.post('/', { schema: createServiceSchema }, adminServiceController.createService);
  fastify.post('/add', { schema: createServiceSchema }, adminServiceController.createService);
  fastify.put('/:id', { schema: updateServiceSchema }, adminServiceController.updateService);
  fastify.delete('/:id', adminServiceController.deleteService);
};

export default adminServiceRoutes;
