import { FastifyRequest, FastifyReply } from 'fastify';
import { Op } from 'sequelize';
import { Admin, Customer, Salon } from '../models';
import { ResponseUtil } from '../utils/response';
import { ForbiddenError } from '../utils/errors';
import type { AuthenticatedRole } from '../types/fastify';

const SALON_ADMIN_ROLES: AuthenticatedRole[] = ['salon_admin', 'admin', 'manager'];

/**
 * PreHandler hook factory to enforce Role-Based Access Control (RBAC).
 */
export function authorizeRoles(...allowedRoles: AuthenticatedRole[]) {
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

/**
 * Verifies the authenticated user is an active Super Admin in the database.
 */
export async function requireSuperAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.user) {
    ResponseUtil.error(reply, 'Authentication required', 401);
    return;
  }

  if (request.user.role !== 'super_admin') {
    ResponseUtil.error(reply, 'Forbidden: Super Admin access required', 403);
    return;
  }

  const admin = await Admin.findByPk(request.user.id, {
    attributes: ['id', 'role', 'is_active', 'salon_id'],
  });

  if (!admin || admin.role !== 'super_admin') {
    ResponseUtil.error(reply, 'Super Admin account not found', 401);
    return;
  }

  if (!admin.is_active) {
    ResponseUtil.error(reply, 'Super Admin account has been deactivated', 403);
    return;
  }

  request.user.salon_id = null;
}

/**
 * Verifies the authenticated user is an active Salon Admin assigned to a valid salon.
 * Always resolves authoritative salon_id from the database (never trusts client input).
 */
export async function requireSalonAdmin(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.user) {
    ResponseUtil.error(reply, 'Authentication required', 401);
    return;
  }

  if (!SALON_ADMIN_ROLES.includes(request.user.role)) {
    ResponseUtil.error(
      reply,
      `Forbidden: Role '${request.user.role}' does not have access to Salon Admin resources`,
      403
    );
    return;
  }

  const admin = await Admin.findOne({
    where: {
      id: request.user.id,
      role: { [Op.in]: SALON_ADMIN_ROLES },
    },
    attributes: ['id', 'role', 'is_active', 'salon_id'],
  });

  if (!admin) {
    ResponseUtil.error(reply, 'Salon Admin account not found', 401);
    return;
  }

  if (!admin.is_active) {
    ResponseUtil.error(reply, 'Salon Admin account has been deactivated', 403);
    return;
  }

  if (!admin.salon_id) {
    ResponseUtil.error(reply, 'Salon Admin is not assigned to any salon', 403);
    return;
  }

  request.user.salon_id = admin.salon_id;
}

/**
 * Verifies the authenticated user is an active Customer in the database.
 */
export async function requireCustomer(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  if (!request.user) {
    ResponseUtil.error(reply, 'Authentication required', 401);
    return;
  }

  if (request.user.role !== 'customer') {
    ResponseUtil.error(
      reply,
      `Forbidden: Role '${request.user.role}' does not have access to customer resources`,
      403
    );
    return;
  }

  const customer = await Customer.findByPk(request.user.id, {
    attributes: ['id', 'is_active', 'salon_id'],
  });

  if (!customer) {
    ResponseUtil.error(reply, 'Customer account not found', 401);
    return;
  }

  if (!customer.is_active) {
    ResponseUtil.error(reply, 'Customer account has been deactivated', 403);
    return;
  }

  request.user.salon_id = customer.salon_id ?? null;
}

export interface SalonAccessOptions {
  /** If set, checks route param `request.params[paramKey]` against authenticated salon_id */
  paramKey?: string;
  /** If true, blocks access when the target salon is suspended, rejected, pending, or inactive */
  requireOperationalSalon?: boolean;
}

/**
 * PreHandler factory enforcing tenant isolation and salon operational status.
 */
export function requireSalonAccess(options: SalonAccessOptions = {}) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (!request.user) {
      ResponseUtil.error(reply, 'Authentication required', 401);
      return;
    }

    if (request.user.role === 'super_admin') {
      return;
    }

    let targetSalonId: number | null = request.user.salon_id ?? null;

    if (options.paramKey) {
      const params = request.params as Record<string, string> | undefined;
      const rawParam = params?.[options.paramKey];
      const parsedParam = rawParam ? parseInt(rawParam, 10) : NaN;
      if (!Number.isInteger(parsedParam) || parsedParam <= 0) {
        ResponseUtil.error(reply, 'Invalid salon identifier', 400);
        return;
      }

      if (SALON_ADMIN_ROLES.includes(request.user.role) && parsedParam !== request.user.salon_id) {
        ResponseUtil.error(reply, 'Forbidden: Cross-salon access is not permitted', 403);
        return;
      }

      targetSalonId = parsedParam;
    }

    if (SALON_ADMIN_ROLES.includes(request.user.role) && !targetSalonId) {
      ResponseUtil.error(reply, 'Forbidden: Salon scope missing for admin account', 403);
      return;
    }

    if (options.requireOperationalSalon && targetSalonId) {
      const salon = await Salon.findByPk(targetSalonId, {
        attributes: ['id', 'status', 'is_active'],
      });
      if (!salon) {
        ResponseUtil.error(reply, 'Salon not found', 404);
        return;
      }
      if (!salon.isOperational()) {
        ResponseUtil.error(
          reply,
          `Salon is currently ${salon.status} and cannot process this operation`,
          403
        );
        return;
      }
    }
  };
}

// Backward-compatible alias for existing Salon Admin routes
export const requireAdmin = requireSalonAdmin;

/**
 * Extracts authoritative salon_id from an authenticated Salon Admin request.
 */
export function getAuthenticatedSalonId(request: FastifyRequest): number {
  const salonId = request.user?.salon_id;
  if (!salonId) {
    throw new ForbiddenError('Salon scope missing for authenticated admin');
  }
  return salonId;
}

export default authorizeRoles;
