import { FastifyRequest, FastifyReply } from 'fastify';
import dashboardService from '../services/dashboard.service';
import { ResponseUtil } from '../utils/response';
import { getAuthenticatedSalonId } from '../plugins/authorize';

export class DashboardController {
  /**
   * Retrieves aggregated business metrics strictly for the admin's salon.
   */
  public async getDashboardMetrics(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    try {
      const salonId = getAuthenticatedSalonId(request);
      const metrics = await dashboardService.getDashboardMetrics(salonId);
      return ResponseUtil.success(reply, metrics, 'Dashboard metrics retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve dashboard metrics', statusCode);
    }
  }
}

export default new DashboardController();
