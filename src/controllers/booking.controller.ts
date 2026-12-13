import { FastifyRequest, FastifyReply } from 'fastify';
import bookingService, { CreateBookingInput } from '../services/booking.service';
import { ResponseUtil } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export interface CheckSlotsQuery {
  service_id: string;
  date: string;
  staff_id?: string;
}

export interface CustomerBookingsQuery {
  salon_id?: number;
  status?: string;
  page?: number;
  limit?: number;
}

export class BookingController {
  /**
   * Handles creating a new appointment booking for the authenticated customer.
   */
  public async createBooking(
    request: FastifyRequest<{ Body: CreateBookingInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const booking = await bookingService.createBooking(request.user.id, request.body);
      return ResponseUtil.success(reply, booking, 'Booking created successfully', 201);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to create booking', statusCode);
    }
  }

  /**
   * Queries available booking slots for a service on a given date.
   */
  public async checkAvailableSlots(
    request: FastifyRequest<{ Querystring: CheckSlotsQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const serviceId = parseInt(request.query.service_id, 10);
      const staffId = request.query.staff_id ? parseInt(request.query.staff_id, 10) : undefined;

      const slots = await bookingService.checkAvailableSlots(serviceId, request.query.date, staffId);
      return ResponseUtil.success(reply, slots, 'Available slots retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to check available slots', statusCode);
    }
  }

  /**
   * Retrieves booking history for the authenticated customer.
   */
  public async getCustomerBookings(
    request: FastifyRequest<{ Querystring: CustomerBookingsQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const result = await bookingService.getCustomerBookings(request.user.id, request.query);
      return ResponseUtil.success(reply, result, 'Customer bookings retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve bookings', statusCode);
    }
  }

  /**
   * Retrieves single booking details by booking ID for the authenticated customer.
   */
  public async getBookingDetails(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const bookingId = parseInt(request.params.id, 10);
      const booking = await bookingService.getBookingDetails(request.user.id, bookingId);
      return ResponseUtil.success(reply, booking, 'Booking details retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve booking details', statusCode);
    }
  }

  /**
   * Cancels a pending or accepted booking for the authenticated customer.
   */
  public async cancelBooking(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const bookingId = parseInt(request.params.id, 10);
      const booking = await bookingService.cancelBooking(request.user.id, bookingId);
      return ResponseUtil.success(reply, booking, 'Booking cancelled successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to cancel booking', statusCode);
    }
  }
}

export default new BookingController();

