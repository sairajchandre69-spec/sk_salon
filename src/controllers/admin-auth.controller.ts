import { FastifyRequest, FastifyReply } from 'fastify';
import adminAuthService, { AdminLoginInput } from '../services/admin-auth.service';
import { ResponseUtil } from '../utils/response';

export class AdminAuthController {
  /**
   * Handles admin login authentication.
   */
  public async login(
    request: FastifyRequest<{ Body: AdminLoginInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await adminAuthService.login(request.body);
      return ResponseUtil.success(reply, result, 'Admin logged in successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Admin login failed', statusCode);
    }
  }

  /**
   * Handles admin token rotation.
   */
  public async refreshToken(
    request: FastifyRequest<{ Body: { refreshToken: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await adminAuthService.refreshToken(request.body?.refreshToken);
      return ResponseUtil.success(reply, result, 'Admin token refreshed successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to refresh admin token', statusCode);
    }
  }

  /**
   * Handles admin session revocation and logout.
   */
  public async logout(
    request: FastifyRequest<{ Body: { refreshToken?: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await adminAuthService.logout(request.body?.refreshToken || '');
      return ResponseUtil.success(reply, result, 'Admin logged out successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Admin logout failed', statusCode);
    }
  }
}

export default new AdminAuthController();

