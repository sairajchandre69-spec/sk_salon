import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import staffController from '../../controllers/staff.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSalonAdmin, requireSalonAccess } from '../../plugins/authorize';
import { createStaffSchema, updateStaffSchema } from '../../schemas/staff.schema';

export const adminStaffRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSalonAdmin);
  fastify.addHook('preHandler', requireSalonAccess());

  fastify.get('/', staffController.getAllStaff);
  fastify.post('/', { schema: createStaffSchema }, staffController.createStaff);
  fastify.post('/add', { schema: createStaffSchema }, staffController.createStaff);
  fastify.get('/:id/schedule', staffController.getStaffSchedule);
  fastify.get('/:id', staffController.getStaffById);
  fastify.put('/:id', { schema: updateStaffSchema }, staffController.updateStaff);
  fastify.delete('/:id', staffController.deleteStaff);
};

export default adminStaffRoutes;
