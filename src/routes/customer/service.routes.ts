import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import serviceController from '../../controllers/service.controller';

export const customerServiceRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  // Public access: anyone can browse active services and view service details
  fastify.get('/', serviceController.getAllServices);
  fastify.get('/:id', serviceController.getServiceDetails);
};

export default customerServiceRoutes;

