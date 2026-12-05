import { FastifyRequest, FastifyReply } from 'fastify';
import dashboardService from '../services/dashboard.service';
import { ResponseUtil } from '../utils/response';

export class DashboardController {
  /**
   * Retrieves aggregated business metrics for the admin dashboard.
   */
  public async getDashboardMetrics(_request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    try {
      const metrics = await dashboardService.getDashboardMetrics();
      return ResponseUtil.success(reply, metrics, 'Dashboard metrics retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve dashboard metrics', statusCode);
    }
  }
}

export default new DashboardController();
