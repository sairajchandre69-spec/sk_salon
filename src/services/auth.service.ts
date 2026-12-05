import { Customer, RefreshToken } from '../models';
import { ConflictError, UnauthorizedError, ForbiddenError } from '../utils/errors';
import { TokenUtil } from '../utils/token';

export interface RegisterCustomerInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  profile_image?: string | null;
}

export interface LoginCustomerInput {
  email: string;
  password: string;
}

export interface AuthTokensResult {
  customer: Record<string, unknown>;
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  /**
   * Registers a new customer, hashes password via model hooks, and issues auth tokens.
   */
  public async register(input: RegisterCustomerInput): Promise<AuthTokensResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    // 1. Verify email uniqueness
    const existing = await Customer.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictError('A customer with this email address already exists');
    }

    // 2. Create customer record (password hashed via Sequelize beforeCreate hook)
    const customer = await Customer.create({
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      password: input.password,
      profile_image: input.profile_image || null,
      is_active: true,
    });

    // 3. Issue access token
    const accessToken = TokenUtil.generateAccessToken({
      id: customer.id,
      email: customer.email,
      role: 'customer',
    });

    // 4. Issue and persist refresh token
    const refreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: refreshTokenString,
      user_type: 'customer',
      user_id: customer.id,
      expires_at: TokenUtil.getRefreshTokenExpiry(30),
      is_revoked: false,
    });

    return {
      customer: customer.toJSON(),
      accessToken,
      refreshToken: refreshTokenString,
    };
  }

  /**
   * Authenticates a customer by verifying credentials, active status, and issuing fresh tokens.
   */
  public async login(input: LoginCustomerInput): Promise<AuthTokensResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    // 1. Locate customer by email
    const customer = await Customer.findOne({ where: { email: normalizedEmail } });
    if (!customer) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // 2. Check if customer account is active
    if (!customer.is_active) {
      throw new ForbiddenError('Your account has been deactivated. Please contact support.');
    }

    // 3. Verify bcrypt password hash
    const isPasswordValid = await customer.comparePassword(input.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // 4. Issue access token
    const accessToken = TokenUtil.generateAccessToken({
      id: customer.id,
      email: customer.email,
      role: 'customer',
    });

    // 5. Issue and persist refresh token
    const refreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: refreshTokenString,
      user_type: 'customer',
      user_id: customer.id,
      expires_at: TokenUtil.getRefreshTokenExpiry(30),
      is_revoked: false,
    });

    return {
      customer: customer.toJSON(),
      accessToken,
      refreshToken: refreshTokenString,
    };
  }

  /**
   * Rotates refresh tokens and issues a new access token for valid sessions.
   */
  public async refreshToken(tokenString: string): Promise<{ accessToken: string; refreshToken: string }> {
    if (!tokenString) {
      throw new UnauthorizedError('Refresh token is required');
    }

    // 1. Locate active, non-revoked refresh token
    const storedToken = await RefreshToken.findOne({
      where: {
        token: tokenString,
        user_type: 'customer',
        is_revoked: false,
      },
    });

    if (!storedToken || !storedToken.isValid()) {
      throw new UnauthorizedError('Refresh token is invalid, expired, or revoked');
    }

    // 2. Verify customer existence and status
    const customer = await Customer.findByPk(storedToken.user_id);
    if (!customer || !customer.is_active) {
      throw new UnauthorizedError('Customer account is no longer active');
    }

    // 3. Revoke current refresh token (prevent reuse / token replay)
    storedToken.is_revoked = true;
    await storedToken.save();

    // 4. Generate new token pair (Token Rotation)
    const newAccessToken = TokenUtil.generateAccessToken({
      id: customer.id,
      email: customer.email,
      role: 'customer',
    });

    const newRefreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: newRefreshTokenString,
      user_type: 'customer',
      user_id: customer.id,
      expires_at: TokenUtil.getRefreshTokenExpiry(30),
      is_revoked: false,
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshTokenString,
    };
  }

  /**
   * Logs out customer by revoking their active refresh token session.
   */
  public async logout(tokenString: string): Promise<{ message: string }> {
    if (!tokenString) {
      return { message: 'Logged out successfully' };
    }

    const storedToken = await RefreshToken.findOne({
      where: {
        token: tokenString,
        user_type: 'customer',
      },
    });

    if (storedToken) {
      storedToken.is_revoked = true;
      await storedToken.save();
    }

    return { message: 'Logged out successfully' };
  }
}

export default new AuthService();
