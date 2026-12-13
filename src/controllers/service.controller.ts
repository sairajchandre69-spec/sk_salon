import { FastifyRequest, FastifyReply } from 'fastify';
import serviceService from '../services/service.service';
import { ResponseUtil } from '../utils/response';

export interface GetServicesQuery {
  salon_id?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export class ServiceController {
  /**
   * Retrieves active services with search and filtering.
   */
  public async getAllServices(
    request: FastifyRequest<{ Querystring: GetServicesQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await serviceService.getAllServices(request.query);
      return ResponseUtil.success(reply, result, 'Services retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve services', statusCode);
    }
  }

  /**
   * Retrieves specific service details by service ID.
   */
  public async getServiceDetails(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const serviceId = parseInt(request.params.id, 10);
      const service = await serviceService.getServiceDetails(serviceId);
      return ResponseUtil.success(reply, service, 'Service details retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve service details', statusCode);
    }
  }
}

export default new ServiceController();

