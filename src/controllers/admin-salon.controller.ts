import { FastifyRequest, FastifyReply } from 'fastify';
import adminSalonService, { UpdateOwnSalonInput } from '../services/admin-salon.service';
import { ResponseUtil } from '../utils/response';
import { getAuthenticatedSalonId } from '../plugins/authorize';
import { parsePositiveInt } from '../utils/pagination';
import { BadRequestError } from '../utils/errors';

export class AdminSalonController {
  public async getOwnSalon(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const data = await adminSalonService.getOwnSalon(salonId);
      return ResponseUtil.success(reply, data, 'Salon details retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon details', error.statusCode || 500);
    }
  }

  public async updateOwnSalon(
    request: FastifyRequest<{ Body: UpdateOwnSalonInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const salon = await adminSalonService.updateOwnSalon(salonId, request.body);
      return ResponseUtil.success(reply, salon, 'Salon details updated successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to update salon details', error.statusCode || 500);
    }
  }

  public async getOwnCustomers(
    request: FastifyRequest<{ Querystring: { search?: string; page?: number; limit?: number } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const data = await adminSalonService.getOwnCustomers(salonId, request.query);
      return ResponseUtil.success(reply, data, 'Salon customers retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon customers', error.statusCode || 500);
    }
  }

  public async getOwnCustomerById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const customerId = parsePositiveInt(request.params.id);
      if (!customerId) {
        throw new BadRequestError('Invalid customer ID');
      }
      const data = await adminSalonService.getOwnCustomerById(salonId, customerId);
      return ResponseUtil.success(reply, data, 'Customer details retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve customer details', error.statusCode || 500);
    }
  }
}

export default new AdminSalonController();
