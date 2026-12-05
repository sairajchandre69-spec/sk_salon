import { FastifyRequest, FastifyReply } from 'fastify';
import customerProfileService, { UpdateCustomerProfileInput } from '../services/customer-profile.service';
import { ResponseUtil } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class CustomerProfileController {
  /**
   * Retrieves profile details for the authenticated customer.
   */
  public async getProfile(request: FastifyRequest, reply: FastifyReply): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const profile = await customerProfileService.getProfile(request.user.id);
      return ResponseUtil.success(reply, profile, 'Profile retrieved successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to retrieve profile', statusCode);
    }
  }

  /**
   * Updates profile fields for the authenticated customer.
   */
  public async updateProfile(
    request: FastifyRequest<{ Body: UpdateCustomerProfileInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const updated = await customerProfileService.updateProfile(request.user.id, request.body);
      return ResponseUtil.success(reply, updated, 'Profile updated successfully', 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to update profile', statusCode);
    }
  }

  /**
   * Updates password for the authenticated customer.
   */
  public async changePassword(
    request: FastifyRequest<{ Body: { currentPassword: string; newPassword: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      if (!request.user) {
        throw new UnauthorizedError('Customer authentication required');
      }

      const result = await customerProfileService.changePassword(
        request.user.id,
        request.body.currentPassword,
        request.body.newPassword
      );
      return ResponseUtil.success(reply, result, result.message, 200);
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to change password', statusCode);
    }
  }
}

export default new CustomerProfileController();

