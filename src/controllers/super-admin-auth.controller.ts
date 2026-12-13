import { FastifyRequest, FastifyReply } from 'fastify';
import superAdminAuthService, { AdminLoginInput } from '../services/super-admin-auth.service';
import { ResponseUtil } from '../utils/response';

export class SuperAdminAuthController {
  public async login(
    request: FastifyRequest<{ Body: AdminLoginInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await superAdminAuthService.login(request.body);
      return ResponseUtil.success(reply, result, 'Super Admin logged in successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Super Admin login failed', statusCode);
    }
  }

  public async refreshToken(
    request: FastifyRequest<{ Body: { refreshToken: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await superAdminAuthService.refreshToken(request.body?.refreshToken);
      return ResponseUtil.success(reply, result, 'Super Admin token refreshed successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to refresh Super Admin token', statusCode);
    }
  }

  public async logout(
    request: FastifyRequest<{ Body: { refreshToken?: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await superAdminAuthService.logout(request.body?.refreshToken || '');
      return ResponseUtil.success(reply, result, 'Super Admin logged out successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Super Admin logout failed', statusCode);
    }
  }
}

export default new SuperAdminAuthController();
