import { FastifyRequest, FastifyReply } from 'fastify';
import adminBookingService, {
  AdminBookingFilterOptions,
} from '../services/admin-booking.service';
import { ResponseUtil } from '../utils/response';

export class AdminBookingController {
  /**
   * Retrieves all bookings with filtering and pagination.
   */
  public async getAllBookings(
    request: FastifyRequest<{ Querystring: AdminBookingFilterOptions }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await adminBookingService.getAllBookings(request.query);
      return ResponseUtil.success(reply, result, 'Bookings retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve bookings', statusCode);
    }
  }

  /**
   * Retrieves single booking details by ID.
   */
  public async getBookingById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const bookingId = parseInt(request.params.id, 10);
      const booking = await adminBookingService.getBookingById(bookingId);
      return ResponseUtil.success(reply, booking, 'Booking details retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve booking', statusCode);
    }
  }

  /**
   * Assigns a staff technician to a booking with conflict checking.
   */
  public async assignStaff(
    request: FastifyRequest<{ Params: { id: string }; Body: { staff_id: number } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const bookingId = parseInt(request.params.id, 10);
      const staffId = Number(request.body.staff_id);
      const updated = await adminBookingService.assignStaff(bookingId, staffId);
      return ResponseUtil.success(reply, updated, 'Staff assigned to booking successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to assign staff', statusCode);
    }
  }

  /**
   * Accepts a pending booking.
   */
  public async acceptBooking(
    request: FastifyRequest<{ Params: { id: string }; Body: { staff_id?: number } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const bookingId = parseInt(request.params.id, 10);
      const staffId = request.body?.staff_id ? Number(request.body.staff_id) : undefined;
      const accepted = await adminBookingService.acceptBooking(bookingId, staffId);
      return ResponseUtil.success(reply, accepted, 'Booking accepted successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to accept booking', statusCode);
    }
  }

  /**
   * Rejects a booking with an administrative reason.
   */
  public async rejectBooking(
    request: FastifyRequest<{ Params: { id: string }; Body: { rejection_reason: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const bookingId = parseInt(request.params.id, 10);
      const rejected = await adminBookingService.rejectBooking(
        bookingId,
        request.body?.rejection_reason
      );
      return ResponseUtil.success(reply, rejected, 'Booking rejected successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to reject booking', statusCode);
    }
  }

  /**
   * Marks an accepted booking as completed.
   */
  public async completeBooking(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const bookingId = parseInt(request.params.id, 10);
      const completed = await adminBookingService.completeBooking(bookingId);
      return ResponseUtil.success(reply, completed, 'Booking marked as completed successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to complete booking', statusCode);
    }
  }
}

export default new AdminBookingController();

