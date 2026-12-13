import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import adminSalonController from '../../controllers/admin-salon.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireSalonAdmin, requireSalonAccess } from '../../plugins/authorize';
import { updateOwnSalonSchema } from '../../schemas/salon.schema';

export const adminSalonRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireSalonAdmin);
  fastify.addHook('preHandler', requireSalonAccess());

  fastify.get('/', adminSalonController.getOwnSalon);
  fastify.put('/', { schema: updateOwnSalonSchema }, adminSalonController.updateOwnSalon);
};

export default adminSalonRoutes;
