import { FastifyRequest, FastifyReply } from 'fastify';
import { TokenUtil } from '../utils/token';
import { ResponseUtil } from '../utils/response';

/**
 * PreHandler hook to authenticate JWT access tokens on protected routes.
 */
export async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    ResponseUtil.error(reply, 'Authorization header with Bearer token is required', 401);
    return;
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    ResponseUtil.error(reply, 'Authorization header with Bearer token is required', 401);
    return;
  }

  try {
    const decoded = TokenUtil.verifyAccessToken(token);
    request.user = decoded;
  } catch {
    ResponseUtil.error(reply, 'Access token is invalid or has expired', 401);
    return;
  }
}

export default authenticate;
