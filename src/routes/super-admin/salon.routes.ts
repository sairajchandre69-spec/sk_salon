import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import superAdminSalonController from '../../controllers/super-admin-salon.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSuperAdmin } from '../../plugins/authorize';
import {
  createOrAssignSalonAdminSchema,
  createSalonSchema,
  rejectSalonSchema,
  salonIdParamSchema,
  updateSalonSchema,
} from '../../schemas/salon.schema';

export const superAdminSalonRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSuperAdmin);

  fastify.post('/', { schema: createSalonSchema }, superAdminSalonController.createSalon);
  fastify.get('/', superAdminSalonController.getAllSalons);
  fastify.get('/:id', { schema: salonIdParamSchema }, superAdminSalonController.getSalonById);
  fastify.put('/:id', { schema: updateSalonSchema }, superAdminSalonController.updateSalon);
  fastify.delete('/:id', { schema: salonIdParamSchema }, superAdminSalonController.deactivateSalon);

  fastify.patch('/:id/approve', { schema: salonIdParamSchema }, superAdminSalonController.approveSalon);
  fastify.patch('/:id/reject', { schema: rejectSalonSchema }, superAdminSalonController.rejectSalon);
  fastify.patch('/:id/suspend', { schema: salonIdParamSchema }, superAdminSalonController.suspendSalon);
  fastify.patch('/:id/activate', { schema: salonIdParamSchema }, superAdminSalonController.activateSalon);

  fastify.post('/:id/admins', { schema: createOrAssignSalonAdminSchema }, superAdminSalonController.createOrAssignAdmin);
  fastify.get('/:id/admins', { schema: salonIdParamSchema }, superAdminSalonController.getSalonAdmins);
  fastify.get('/:id/customers', { schema: salonIdParamSchema }, superAdminSalonController.getSalonCustomers);
  fastify.get('/:id/bookings', { schema: salonIdParamSchema }, superAdminSalonController.getSalonBookings);
  fastify.get('/:id/stats', { schema: salonIdParamSchema }, superAdminSalonController.getSalonStats);
};

export default superAdminSalonRoutes;
