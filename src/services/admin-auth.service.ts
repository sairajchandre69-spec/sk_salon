import { Admin, RefreshToken } from '../models';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { TokenUtil } from '../utils/token';

export interface AdminLoginInput {
  email: string;
  password: string;
}

export interface AdminAuthResult {
  admin: Record<string, unknown>;
  accessToken: string;
  refreshToken: string;
}

export class AdminAuthService {
  /**
   * Authenticates an admin user and issues an admin JWT access token & refresh token.
   */
  public async login(input: AdminLoginInput): Promise<AdminAuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    // 1. Locate admin user
    const admin = await Admin.findOne({ where: { email: normalizedEmail } });
    if (!admin) {
      throw new UnauthorizedError('Invalid admin email or password');
    }

    // 2. Check active state
    if (!admin.is_active) {
      throw new ForbiddenError('Admin account has been deactivated. Contact super administrator.');
    }

    // 3. Compare password
    const isPasswordValid = await admin.comparePassword(input.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid admin email or password');
    }

    // 4. Issue access token with admin role
    const accessToken = TokenUtil.generateAccessToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
    });

    // 5. Issue and persist refresh token
    const refreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: refreshTokenString,
      user_type: 'admin',
      user_id: admin.id,
      expires_at: TokenUtil.getRefreshTokenExpiry(30),
      is_revoked: false,
    });

    return {
      admin: admin.toJSON(),
      accessToken,
      refreshToken: refreshTokenString,
    };
  }

  /**
   * Refreshes admin access token using a valid admin refresh token.
   */
  public async refreshToken(tokenString: string): Promise<{ accessToken: string; refreshToken: string }> {
    if (!tokenString) {
      throw new UnauthorizedError('Refresh token is required');
    }

    const storedToken = await RefreshToken.findOne({
      where: {
        token: tokenString,
        user_type: 'admin',
        is_revoked: false,
      },
    });

    if (!storedToken || !storedToken.isValid()) {
      throw new UnauthorizedError('Admin refresh token is invalid or expired');
    }

    const admin = await Admin.findByPk(storedToken.user_id);
    if (!admin || !admin.is_active) {
      throw new UnauthorizedError('Admin account is inactive or not found');
    }

    storedToken.is_revoked = true;
    await storedToken.save();

    const newAccessToken = TokenUtil.generateAccessToken({
      id: admin.id,
      email: admin.email,
      role: admin.role,
    });

    const newRefreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: newRefreshTokenString,
      user_type: 'admin',
      user_id: admin.id,
      expires_at: TokenUtil.getRefreshTokenExpiry(30),
      is_revoked: false,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshTokenString,
    };
  }

  /**
   * Logs out admin by revoking the refresh token session.
   */
  public async logout(tokenString: string): Promise<{ message: string }> {
    if (!tokenString) {
      return { message: 'Logged out successfully' };
    }

    const storedToken = await RefreshToken.findOne({
      where: {
        token: tokenString,
        user_type: 'admin',
      },
    });

    if (storedToken) {
      storedToken.is_revoked = true;
      await storedToken.save();
    }

    return { message: 'Admin logged out successfully' };
  }
}

export default new AdminAuthService();

