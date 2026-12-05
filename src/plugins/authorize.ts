import { FastifyRequest, FastifyReply } from 'fastify';
import { ResponseUtil } from '../utils/response';

/**
 * PreHandler hook factory to enforce Role-Based Access Control (RBAC).
 * @param allowedRoles List of roles permitted to access the route
 */
export function authorizeRoles(...allowedRoles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      ResponseUtil.error(reply, 'Authentication required before authorization check', 401);
      return;
    }

    if (!allowedRoles.includes(request.user.role)) {
      ResponseUtil.error(
        reply,
        `Forbidden: Role '${request.user.role}' does not have access to this resource`,
        403
      );
      return;
    }
  };
}

export const requireCustomer = authorizeRoles('customer');
export const requireAdmin = authorizeRoles('admin', 'super_admin', 'manager');
export const requireSuperAdmin = authorizeRoles('super_admin');

export default authorizeRoles;

