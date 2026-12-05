import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import bookingController from '../../controllers/booking.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireCustomer } from '../../plugins/authorize';
import { createBookingSchema, bookingIdParamSchema } from '../../schemas/booking.schema';

export const customerBookingRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  // Protect all customer booking routes with JWT authentication & Customer role check
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireCustomer);
  fastify.post('/', { schema: createBookingSchema }, bookingController.createBooking);
  fastify.get('/', bookingController.getCustomerBookings);
  fastify.get('/:id', { schema: bookingIdParamSchema }, bookingController.getBookingDetails);
  fastify.patch('/:id/cancel', { schema: bookingIdParamSchema }, bookingController.cancelBooking);
};

export default customerBookingRoutes;

