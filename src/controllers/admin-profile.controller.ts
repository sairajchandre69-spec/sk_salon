import { FastifyRequest, FastifyReply } from 'fastify';
import adminProfileService, { UpdateAdminProfileInput } from '../services/admin-profile.service';
import { ResponseUtil } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class AdminProfileController {
  /**
   * Retrieves profile details for the authenticated admin.
   */
  public async getProfile(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Admin authentication required');
      }

      const profile = await adminProfileService.getProfile(request.user.id);
      return ResponseUtil.success(reply, profile, 'Admin profile retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve admin profile', statusCode);
    }
  }

  /**
   * Updates admin profile information.
   */
  public async updateProfile(
    request: FastifyRequest<{ Body: UpdateAdminProfileInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Admin authentication required');
      }

      const updated = await adminProfileService.updateProfile(request.user.id, request.body);
      return ResponseUtil.success(reply, updated, 'Admin profile updated successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to update admin profile', statusCode);
    }
  }

  /**
   * Updates password for the authenticated admin user.
   */
  public async changePassword(
    request: FastifyRequest<{ Body: { currentPassword: string; newPassword: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Admin authentication required');
      }

      const result = await adminProfileService.changePassword(
        request.user.id,
        request.body.currentPassword,
        request.body.newPassword
      );
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to change admin password', statusCode);
    }
  }
}

export default new AdminProfileController();

