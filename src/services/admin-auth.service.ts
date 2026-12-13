import {
  AdminLoginInput,
  AdminSessionResult,
  SALON_ADMIN_ROLES,
  authenticateAdminForRoles,
  logoutAdminSession,
  refreshAdminSessionForRoles,
} from './super-admin-auth.service';

export type { AdminLoginInput, AdminSessionResult as AdminAuthResult };

export class AdminAuthService {
  /**
   * Authenticates a Salon Admin user and issues a salon-scoped JWT access token & refresh token.
   */
  public async login(input: AdminLoginInput): Promise<AdminSessionResult> {
    return authenticateAdminForRoles(input, SALON_ADMIN_ROLES, 'Salon Admin');
  }

  /**
   * Refreshes Salon Admin access token using a valid admin refresh token.
   */
  public async refreshToken(
    tokenString: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    return refreshAdminSessionForRoles(tokenString, SALON_ADMIN_ROLES, 'Salon Admin');
  }

  /**
   * Logs out Salon Admin by revoking the refresh token session.
   */
  public async logout(tokenString: string): Promise<{ message: string }> {
    return logoutAdminSession(tokenString, SALON_ADMIN_ROLES, 'Admin logged out successfully');
  }
}

export default new AdminAuthService();
