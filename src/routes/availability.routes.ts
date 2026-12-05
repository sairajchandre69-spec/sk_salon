import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import bookingController from '../controllers/booking.controller';
import { checkSlotsSchema } from '../schemas/booking.schema';

export const availabilityRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  // Public availability endpoint allowing clients to query free slots before creating a booking
  fastify.get('/', { schema: checkSlotsSchema }, bookingController.checkAvailableSlots);
};

export default availabilityRoutes;

