import { FastifyInstance, FastifyPluginAsync } from 'fastify';

// Super Admin Route Plugin
import superAdminRoutes from './super-admin';

// Customer Route Plugins
import customerAuthRoutes from './customer/auth.routes';
import customerSalonRoutes from './customer/salon.routes';
import customerServiceRoutes from './customer/service.routes';
import customerBookingRoutes from './customer/booking.routes';
import customerWishlistRoutes from './customer/wishlist.routes';
import customerProfileRoutes from './customer/profile.routes';

// Salon Admin Route Plugins
import adminAuthRoutes from './admin/auth.routes';
import adminDashboardRoutes from './admin/dashboard.routes';
import adminSalonRoutes from './admin/salon.routes';
import adminCustomerRoutes from './admin/customer.routes';
import adminServiceRoutes from './admin/service.routes';
import adminStaffRoutes from './admin/staff.routes';
import adminBookingRoutes from './admin/booking.routes';
import adminProfileRoutes from './admin/profile.routes';

// Shared Availability Route Plugin
import availabilityRoutes from './availability.routes';

export const appRoutes: FastifyPluginAsync = async (fastify: FastifyInstance): Promise<void> => {
  // Super Admin Domain
  fastify.register(superAdminRoutes, { prefix: '/super-admin' });

  // Customer Domain
  fastify.register(customerAuthRoutes, { prefix: '/customer/auth' });
  fastify.register(customerSalonRoutes, { prefix: '/customer/salons' });
  fastify.register(customerServiceRoutes, { prefix: '/customer/services' });
  fastify.register(customerBookingRoutes, { prefix: '/customer/bookings' });
  fastify.register(customerWishlistRoutes, { prefix: '/customer/wishlist' });
  fastify.register(customerProfileRoutes, { prefix: '/customer/profile' });

  // Salon Admin Domain
  fastify.register(adminAuthRoutes, { prefix: '/admin/auth' });
  fastify.register(adminDashboardRoutes, { prefix: '/admin/dashboard' });
  fastify.register(adminSalonRoutes, { prefix: '/admin/salon' });
  fastify.register(adminCustomerRoutes, { prefix: '/admin/customers' });
  fastify.register(adminServiceRoutes, { prefix: '/admin/services' });
  fastify.register(adminStaffRoutes, { prefix: '/admin/staff' });
  fastify.register(adminBookingRoutes, { prefix: '/admin/bookings' });
  fastify.register(adminProfileRoutes, { prefix: '/admin/profile' });

  // Shared Route
  fastify.register(availabilityRoutes, { prefix: '/availability' });
};

export default appRoutes;
