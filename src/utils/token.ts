import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';
import type { AuthenticatedRole } from '../types/fastify';

export interface JwtUserPayload {
  id: number;
  email: string;
  role: AuthenticatedRole;
  salon_id: number | null;
}

export class TokenUtil {
  /**
   * Generates a signed JWT Access Token
   */
  public static generateAccessToken(payload: JwtUserPayload): string {
    const options: SignOptions = {
      expiresIn: (env.JWT_EXPIRES_IN as SignOptions['expiresIn']) || '7d',
    };
    return jwt.sign(payload, env.JWT_SECRET, options);
  }

  /**
   * Verifies and decodes a JWT Access Token
   */
  public static verifyAccessToken(token: string): JwtUserPayload {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtUserPayload;
    return {
      ...decoded,
      salon_id: decoded.salon_id ?? null,
    };
  }

  /**
   * Generates a secure random refresh token string (opaque 80-char hex)
   */
  public static generateRefreshTokenString(): string {
    return crypto.randomBytes(40).toString('hex');
  }

  /**
   * Calculates expiration date for refresh token (default 30 days)
   */
  public static getRefreshTokenExpiry(days: number = 30): Date {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);
    return expiry;
  }
}

export default TokenUtil;
