import sequelize from '../config/database';
import { Admin, RefreshToken, Salon } from '../models';
import type { SalonAttributes } from '../models/Salon';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { PasswordUtil } from '../utils/password';
import { TokenUtil } from '../utils/token';
import type { AdminRole } from '../models/Admin';

export interface AdminLoginInput {
  email: string;
  password: string;
}

export interface AdminSessionResult {
  admin: Record<string, unknown>;
  salon?: SalonAttributes | null;
  accessToken: string;
  refreshToken: string;
}

const SALON_ADMIN_ROLES: AdminRole[] = ['salon_admin', 'admin', 'manager'];

/**
 * Shared authentication helper for both Super Admin and Salon Admin portals,
 * enforcing strict role separation at login and token refresh.
 */
async function authenticateAdminForRoles(
  input: AdminLoginInput,
  allowedRoles: AdminRole[],
  portalLabel: string
): Promise<AdminSessionResult> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const admin = await Admin.findOne({ where: { email: normalizedEmail } });
  if (!admin) {
    throw new UnauthorizedError(`Invalid ${portalLabel} email or password`);
  }

  if (!allowedRoles.includes(admin.role)) {
    throw new ForbiddenError(`Account does not have ${portalLabel} access`);
  }

  if (!admin.is_active) {
    throw new ForbiddenError(`${portalLabel} account has been deactivated.`);
  }

  const isPasswordValid = await admin.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new UnauthorizedError(`Invalid ${portalLabel} email or password`);
  }

  // Safely migrate legacy plaintext password to bcrypt upon successful authentication
  if (!PasswordUtil.isBcryptHash(admin.password)) {
    admin.password = input.password;
    await admin.save();
  }

  let salonJson: SalonAttributes | null = null;
  if (admin.role !== 'super_admin') {
    if (!admin.salon_id) {
      throw new ForbiddenError('Salon Admin account is not assigned to any salon.');
    }
    const salon = await Salon.findByPk(admin.salon_id);
    if (!salon) {
      throw new ForbiddenError('Assigned salon no longer exists.');
    }
    salonJson = salon.toJSON();
  }

  const accessToken = TokenUtil.generateAccessToken({
    id: admin.id,
    email: admin.email,
    role: admin.role,
    salon_id: admin.salon_id ?? null,
  });

  const refreshTokenString = TokenUtil.generateRefreshTokenString();
  await RefreshToken.create({
    token: refreshTokenString,
    user_type: 'admin',
    user_id: admin.id,
    salon_id: admin.salon_id ?? null,
    expires_at: TokenUtil.getRefreshTokenExpiry(30),
    is_revoked: false,
  });

  return {
    admin: admin.toJSON(),
    ...(admin.role !== 'super_admin' ? { salon: salonJson } : {}),
    accessToken,
    refreshToken: refreshTokenString,
  };
}

async function refreshAdminSessionForRoles(
  tokenString: string,
  allowedRoles: AdminRole[],
  portalLabel: string
): Promise<{ accessToken: string; refreshToken: string }> {
  if (!tokenString) {
    throw new UnauthorizedError('Refresh token is required');
  }

  return sequelize.transaction(async (t) => {
    const storedToken = await RefreshToken.findOne({
      where: {
        token: tokenString,
        user_type: 'admin',
        is_revoked: false,
      },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!storedToken || !storedToken.isValid()) {
      throw new UnauthorizedError(`${portalLabel} refresh token is invalid or expired`);
    }

    const admin = await Admin.findByPk(storedToken.user_id, { transaction: t });
    if (!admin || !admin.is_active || !allowedRoles.includes(admin.role)) {
      throw new UnauthorizedError(`${portalLabel} account is inactive or unauthorized`);
    }

    if (admin.role !== 'super_admin' && !admin.salon_id) {
      throw new ForbiddenError('Salon Admin is not assigned to any salon');
    }

    storedToken.is_revoked = true;
    await storedToken.save({ transaction: t });

    const newAccessToken = TokenUtil.generateAccessToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
      salon_id: admin.salon_id ?? null,
    });

    const newRefreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create(
      {
        token: newRefreshTokenString,
        user_type: 'admin',
        user_id: admin.id,
        salon_id: admin.salon_id ?? null,
        expires_at: TokenUtil.getRefreshTokenExpiry(30),
        is_revoked: false,
      },
      { transaction: t }
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshTokenString,
    };
  });
}

async function logoutAdminSession(
  tokenString: string,
  allowedRoles: AdminRole[],
  successMessage: string
): Promise<{ message: string }> {
  if (!tokenString) {
    return { message: successMessage };
  }

  const storedToken = await RefreshToken.findOne({
    where: {
      token: tokenString,
      user_type: 'admin',
    },
  });

  if (storedToken) {
    const admin = await Admin.findByPk(storedToken.user_id, { attributes: ['id', 'role'] });
    if (admin && allowedRoles.includes(admin.role)) {
      storedToken.is_revoked = true;
      await storedToken.save();
    }
  }

  return { message: successMessage };
}

export class SuperAdminAuthService {
  public async login(input: AdminLoginInput): Promise<AdminSessionResult> {
    return authenticateAdminForRoles(input, ['super_admin'], 'Super Admin');
  }

  public async refreshToken(
    tokenString: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    return refreshAdminSessionForRoles(tokenString, ['super_admin'], 'Super Admin');
  }

  public async logout(tokenString: string): Promise<{ message: string }> {
    return logoutAdminSession(tokenString, ['super_admin'], 'Super Admin logged out successfully');
  }
}

export { authenticateAdminForRoles, refreshAdminSessionForRoles, logoutAdminSession, SALON_ADMIN_ROLES };
export default new SuperAdminAuthService();
