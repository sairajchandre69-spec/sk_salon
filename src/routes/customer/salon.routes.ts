import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import customerSalonController from '../../controllers/customer-salon.controller';
import { salonIdParamSchema } from '../../schemas/salon.schema';

export const customerSalonRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.get('/', customerSalonController.getActiveSalons);
  fastify.get('/:id', { schema: salonIdParamSchema }, customerSalonController.getSalonDetails);
  fastify.get('/:id/services', { schema: salonIdParamSchema }, customerSalonController.getSalonServices);
  fastify.get('/:id/staff', { schema: salonIdParamSchema }, customerSalonController.getSalonStaff);
};

export default customerSalonRoutes;
