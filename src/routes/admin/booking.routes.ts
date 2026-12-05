import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import adminBookingController from '../../controllers/admin-booking.controller';
import { authenticate } from '../../plugins/authenticate';
import { requireAdmin } from '../../plugins/authorize';
import {
  bookingIdParamSchema,
  assignStaffSchema,
  updateStatusSchema,
} from '../../schemas/booking.schema';
import { ResponseUtil } from '../../utils/response';

export const adminBookingRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', requireAdmin);

  fastify.get('/', adminBookingController.getAllBookings);
  fastify.get('/:id', { schema: bookingIdParamSchema }, adminBookingController.getBookingById);
  fastify.patch('/:id/assign-staff', { schema: assignStaffSchema }, adminBookingController.assignStaff);

  // Status transition route (accept, reject, or complete booking)
  fastify.patch(
    '/:id/status',
    { schema: updateStatusSchema },
    async (
      request: FastifyRequest<{
        Params: { id: string };
        Body: { status: 'accepted' | 'rejected' | 'completed'; staff_id?: number; rejection_reason?: string };
      }>,
      reply: FastifyReply
    ) => {
      const { status } = request.body;
      if (status === 'accepted') {
        return adminBookingController.acceptBooking(request as any, reply);
      } else if (status === 'rejected') {
        return adminBookingController.rejectBooking(request as any, reply);
      } else if (status === 'completed') {
        return adminBookingController.completeBooking(request as any, reply);
      }
      return ResponseUtil.error(reply, `Unsupported status transition: ${status}`, 400);
    }
  );
};

export default adminBookingRoutes;

