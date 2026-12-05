import { FastifyRequest, FastifyReply } from 'fastify';
import authService, { RegisterCustomerInput, LoginCustomerInput } from '../services/auth.service';
import { ResponseUtil } from '../utils/response';

export class AuthController {
  /**
   * Handles customer account registration.
   */
  public async register(
    request: FastifyRequest<{ Body: RegisterCustomerInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await authService.register(request.body);
      return ResponseUtil.success(
        reply,
        result,
        'Customer account registered successfully',
        201
      );
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Registration failed', statusCode);
    }
  }

  /**
   * Handles customer login and credential validation.
   */
  public async login(
    request: FastifyRequest<{ Body: LoginCustomerInput }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await authService.login(request.body);
      return ResponseUtil.success(
        reply,
        result,
        'Customer logged in successfully',
        200
      );
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Login failed', statusCode);
    }
  }

  /**
   * Refreshes customer JWT access token using a valid refresh token.
   */
  public async refreshToken(
    request: FastifyRequest<{ Body: { refreshToken: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await authService.refreshToken(request.body?.refreshToken);
      return ResponseUtil.success(
        reply,
        result,
        'Token refreshed successfully',
        200
      );
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Failed to refresh token', statusCode);
    }
  }

  /**
   * Handles customer session logout and token revocation.
   */
  public async logout(
    request: FastifyRequest<{ Body: { refreshToken?: string } }>,
    reply: FastifyReply
  ): Promise<FastifyReply> {
    try {
      const result = await authService.logout(request.body?.refreshToken || '');
      return ResponseUtil.success(
        reply,
        result,
        'Logged out successfully',
        200
      );
    } catch (error: any) {
      const statusCode = error.statusCode || 500;
      return ResponseUtil.error(reply, error.message || 'Logout failed', statusCode);
    }
  }
}

export default new AuthController();

