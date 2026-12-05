import { FastifyInstance, FastifyPluginAsync } from 'fastify';

// Customer Route Plugins
import customerAuthRoutes from './customer/auth.routes';
import customerServiceRoutes from './customer/service.routes';
import customerBookingRoutes from './customer/booking.routes';
import customerWishlistRoutes from './customer/wishlist.routes';
import customerProfileRoutes from './customer/profile.routes';

// Admin Route Plugins
import adminAuthRoutes from './admin/auth.routes';
import adminDashboardRoutes from './admin/dashboard.routes';
import adminServiceRoutes from './admin/service.routes';
import adminStaffRoutes from './admin/staff.routes';
import adminBookingRoutes from './admin/booking.routes';
import adminProfileRoutes from './admin/profile.routes';

// Shared Availability Route Plugin
import availabilityRoutes from './availability.routes';

export const appRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  // Customer Domain
  fastify.register(customerAuthRoutes, { prefix: '/customer/auth' });
  fastify.register(customerServiceRoutes, { prefix: '/customer/services' });
  fastify.register(customerBookingRoutes, { prefix: '/customer/bookings' });
  fastify.register(customerWishlistRoutes, { prefix: '/customer/wishlist' });
  fastify.register(customerProfileRoutes, { prefix: '/customer/profile' });

  // Admin Domain
  fastify.register(adminAuthRoutes, { prefix: '/admin/auth' });
  fastify.register(adminDashboardRoutes, { prefix: '/admin/dashboard' });
  fastify.register(adminServiceRoutes, { prefix: '/admin/services' });
  fastify.register(adminStaffRoutes, { prefix: '/admin/staff' });
  fastify.register(adminBookingRoutes, { prefix: '/admin/bookings' });
  fastify.register(adminProfileRoutes, { prefix: '/admin/profile' });

  // Shared Route
  fastify.register(availabilityRoutes, { prefix: '/availability' });
};

export default appRoutes;

