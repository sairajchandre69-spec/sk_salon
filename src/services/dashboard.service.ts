import { getSalonMetrics } from './super-admin-salon.service';

export type DashboardMetricsResult = Awaited<ReturnType<typeof getSalonMetrics>>;

export class DashboardService {
  /**
   * Aggregates key business performance metrics strictly for the authenticated admin's salon.
   */
  public async getDashboardMetrics(salonId: number): Promise<DashboardMetricsResult> {
    return getSalonMetrics(salonId);
  }
}

export default new DashboardService();
