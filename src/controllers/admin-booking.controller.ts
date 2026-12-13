import { FastifyRequest, FastifyReply } from 'fastify';
import adminBookingService, {
  AdminBookingFilterOptions,
} from '../services/admin-booking.service';
import { ResponseUtil } from '../utils/response';
import { getAuthenticatedSalonId } from '../plugins/authorize';

export class AdminBookingController {
  public async getAllBookings(
    request: FastifyRequest<{ Querystring: AdminBookingFilterOptions }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const result = await adminBookingService.getAllBookings(salonId, request.query);
      return ResponseUtil.success(reply, result, 'Bookings retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve bookings', statusCode);
    }
  }

  public async getBookingById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const bookingId = parseInt(request.params.id, 10);
      const booking = await adminBookingService.getBookingById(salonId, bookingId);
      return ResponseUtil.success(reply, booking, 'Booking details retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve booking', statusCode);
    }
  }

  public async assignStaff(
    request: FastifyRequest<{ Params: { id: string }; Body: { staff_id: number } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const bookingId = parseInt(request.params.id, 10);
      const staffId = Number(request.body.staff_id);
      const updated = await adminBookingService.assignStaff(salonId, bookingId, staffId);
      return ResponseUtil.success(reply, updated, 'Staff assigned to booking successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to assign staff', statusCode);
    }
  }

  public async acceptBooking(
    request: FastifyRequest<{ Params: { id: string }; Body: { staff_id?: number } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const bookingId = parseInt(request.params.id, 10);
      const staffId = request.body?.staff_id ? Number(request.body.staff_id) : undefined;
      const accepted = await adminBookingService.acceptBooking(salonId, bookingId, staffId);
      return ResponseUtil.success(reply, accepted, 'Booking accepted successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to accept booking', statusCode);
    }
  }

  public async rejectBooking(
    request: FastifyRequest<{ Params: { id: string }; Body: { rejection_reason: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const bookingId = parseInt(request.params.id, 10);
      const rejected = await adminBookingService.rejectBooking(
        salonId,
        bookingId,
        request.body?.rejection_reason
      );
      return ResponseUtil.success(reply, rejected, 'Booking rejected successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to reject booking', statusCode);
    }
  }

  public async completeBooking(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const bookingId = parseInt(request.params.id, 10);
      const completed = await adminBookingService.completeBooking(salonId, bookingId);
      return ResponseUtil.success(reply, completed, 'Booking marked as completed successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to complete booking', statusCode);
    }
  }
}

export default new AdminBookingController();
