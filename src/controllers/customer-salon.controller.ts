import { FastifyRequest, FastifyReply } from 'fastify';
import customerSalonService from '../services/customer-salon.service';
import { ResponseUtil } from '../utils/response';
import { parsePositiveInt } from '../utils/pagination';
import { BadRequestError } from '../utils/errors';

export class CustomerSalonController {
  public async getActiveSalons(
    request: FastifyRequest<{
      Querystring: { search?: string; city?: string; page?: number; limit?: number };
    }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const data = await customerSalonService.getActiveSalons(request.query);
      return ResponseUtil.success(reply, data, 'Active salons retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salons', error.statusCode || 500);
    }
  }

  public async getSalonDetails(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = parsePositiveInt(request.params.id);
      if (!salonId) {
        throw new BadRequestError('Invalid salon ID');
      }
      const data = await customerSalonService.getSalonDetails(salonId);
      return ResponseUtil.success(reply, data, 'Salon details retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon details', error.statusCode || 500);
    }
  }

  public async getSalonServices(
    request: FastifyRequest<{
      Params: { id: string };
      Querystring: { search?: string; page?: number; limit?: number };
    }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = parsePositiveInt(request.params.id);
      if (!salonId) {
        throw new BadRequestError('Invalid salon ID');
      }
      const data = await customerSalonService.getSalonServices(salonId, request.query);
      return ResponseUtil.success(reply, data, 'Salon services retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon services', error.statusCode || 500);
    }
  }

  public async getSalonStaff(
    request: FastifyRequest<{
      Params: { id: string };
      Querystring: { page?: number; limit?: number };
    }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = parsePositiveInt(request.params.id);
      if (!salonId) {
        throw new BadRequestError('Invalid salon ID');
      }
      const data = await customerSalonService.getSalonStaff(salonId, request.query);
      return ResponseUtil.success(reply, data, 'Salon staff retrieved successfully', 200);
    } catch (error: any) {
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve salon staff', error.statusCode || 500);
    }
  }
}

export default new CustomerSalonController();
