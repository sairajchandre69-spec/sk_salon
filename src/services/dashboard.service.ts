import { Booking, Customer, Staff, Service } from '../models';

export interface DashboardMetricsResult {
  summary: {
    total_bookings: number;
    today_bookings: number;
    pending_bookings: number;
    accepted_bookings: number;
    completed_bookings: number;
    cancelled_bookings: number;
    rejected_bookings: number;
    total_revenue: number;
  };
  counts: {
    total_customers: number;
    total_staff: number;
    total_services: number;
  };
  recent_bookings: Booking[];
}

export class DashboardService {
  /**
   * Aggregates key business performance metrics for the admin dashboard.
   */
  public async getDashboardMetrics(): Promise<DashboardMetricsResult> {
    const today = new Date().toISOString().split('T')[0];

    // 1. Booking Status Counts in parallel
    const [
      totalBookings,
      todayBookings,
      pendingBookings,
      acceptedBookings,
      completedBookings,
      cancelledBookings,
      rejectedBookings,
    ] = await Promise.all([
      Booking.count(),
      Booking.count({ where: { booking_date: today } }),
      Booking.count({ where: { status: 'pending' } }),
      Booking.count({ where: { status: 'accepted' } }),
      Booking.count({ where: { status: 'completed' } }),
      Booking.count({ where: { status: 'cancelled' } }),
      Booking.count({ where: { status: 'rejected' } }),
    ]);

    // 2. Resource counts in parallel
    const [totalCustomers, totalStaff, totalServices] = await Promise.all([
      Customer.count({ where: { is_active: true } }),
      Staff.count({ where: { is_active: true } }),
      Service.count({ where: { is_active: true } }),
    ]);

    // 3. Calculate Total Revenue from completed bookings
    const completedBookingRecords = await Booking.findAll({
      where: { status: 'completed' },
      include: [{ model: Service, as: 'service', attributes: ['price'] }],
    });

    const totalRevenue = completedBookingRecords.reduce((sum, b) => {
      const price = b.service?.price || 0;
      return sum + Number(price);
    }, 0);

    // 4. Retrieve 10 most recent bookings
    const recentBookings = await Booking.findAll({
      limit: 10,
      order: [['created_at', 'DESC']],
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email', 'phone'] },
        { model: Service, as: 'service', attributes: ['id', 'service_name', 'price', 'duration_minutes'] },
        { model: Staff, as: 'staff', attributes: ['id', 'name', 'specialization'] },
      ],
    });

    return {
      summary: {
        total_bookings: totalBookings,
        today_bookings: todayBookings,
        pending_bookings: pendingBookings,
        accepted_bookings: acceptedBookings,
        completed_bookings: completedBookings,
        cancelled_bookings: cancelledBookings,
        rejected_bookings: rejectedBookings,
        total_revenue: parseFloat(totalRevenue.toFixed(2)),
      },
      counts: {
        total_customers: totalCustomers,
        total_staff: totalStaff,
        total_services: totalServices,
      },
      recent_bookings: recentBookings,
    };
  }
}

export default new DashboardService();
