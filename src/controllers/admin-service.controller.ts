import { FastifyRequest, FastifyReply } from 'fastify';
import adminServiceService, {
  CreateServiceInput,
  UpdateServiceInput,
} from '../services/admin-service.service';
import { ResponseUtil } from '../utils/response';

export interface AdminServiceQuery {
  search?: string;
  is_active?: boolean;
  page?: number;
  limit?: number;
}

export class AdminServiceController {
  /**
   * Creates a new service offering.
   */
  public async createService(
    request: FastifyRequest<{ Body: CreateServiceInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const service = await adminServiceService.createService(request.body);
      return ResponseUtil.success(reply, service, 'Service created successfully', 201);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to create service', statusCode);
    }
  }

  /**
   * Updates an existing service offering.
   */
  public async updateService(
    request: FastifyRequest<{ Params: { id: string }; Body: UpdateServiceInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const serviceId = parseInt(request.params.id, 10);
      const updated = await adminServiceService.updateService(serviceId, request.body);
      return ResponseUtil.success(reply, updated, 'Service updated successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to update service', statusCode);
    }
  }

  /**
   * Deactivates a service offering.
   */
  public async deleteService(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const serviceId = parseInt(request.params.id, 10);
      const result = await adminServiceService.deleteService(serviceId);
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to deactivate service', statusCode);
    }
  }

  /**
   * Retrieves all services for administration.
   */
  public async getAllServices(
    request: FastifyRequest<{ Querystring: AdminServiceQuery }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await adminServiceService.getAllServices(request.query);
      return ResponseUtil.success(reply, result, 'Services retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve services', statusCode);
    }
  }

  /**
   * Retrieves a single service by ID.
   */
  public async getServiceById(
    request: FastifyRequest<{ Params: { id: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const serviceId = parseInt(request.params.id, 10);
      const service = await adminServiceService.getServiceById(serviceId);
      return ResponseUtil.success(reply, service, 'Service retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve service', statusCode);
    }
  }
}

export default new AdminServiceController();

