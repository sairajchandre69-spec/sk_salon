import { FastifyRequest, FastifyReply } from 'fastify';
import adminServiceService, {
  CreateServiceInput,
  UpdateServiceInput,
} from '../services/admin-service.service';
import { ResponseUtil } from '../utils/response';
import { getAuthenticatedSalonId } from '../plugins/authorize';

export interface AdminServiceQuery {
  search?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
}

export class AdminServiceController {
  public async createService(
    request: FastifyRequest<{ Body: CreateServiceInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const service = await adminServiceService.createService(salonId, request.body);
      return ResponseUtil.success(reply, service, 'Service created successfully', 201);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to create service', statusCode);
    }
  }

  public async updateService(
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateServiceInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const serviceId = parseInt(request.params.id, 10);
      const updated = await adminServiceService.updateService(salonId, serviceId, request.body);
      return ResponseUtil.success(reply, updated, 'Service updated successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to update service', statusCode);
    }
  }

  public async deleteService(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const serviceId = parseInt(request.params.id, 10);
      const result = await adminServiceService.deleteService(salonId, serviceId);
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to deactivate service', statusCode);
    }
  }

  public async getAllServices(
    request: FastifyRequest<{ Querystring: AdminServiceQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const result = await adminServiceService.getAllServices(salonId, request.query);
      return ResponseUtil.success(reply, result, 'Services retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve services', statusCode);
    }
  }

  public async getServiceById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const serviceId = parseInt(request.params.id, 10);
      const service = await adminServiceService.getServiceById(salonId, serviceId);
      return ResponseUtil.success(reply, service, 'Service retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve service', statusCode);
    }
  }
}

export default new AdminServiceController();
