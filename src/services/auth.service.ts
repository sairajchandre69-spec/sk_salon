import sequelize from '../config/database';
import { Customer, RefreshToken, Salon } from '../models';
import {
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
} from '../utils/errors';
import { PasswordUtil } from '../utils/password';
import { TokenUtil } from '../utils/token';

export interface RegisterCustomerInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  profile_image?: string | null;
  salon_id?: number | null;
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

    const existing = await Customer.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      throw new ConflictError('A customer with this email address already exists');
    }

    let resolvedSalonId: number | null = null;
    if (input.salon_id) {
      const salon = await Salon.findByPk(input.salon_id);
      if (!salon) {
        throw new NotFoundError('Selected salon not found');
      }
      if (!salon.isOperational()) {
        throw new ForbiddenError('Selected salon is not currently active');
      }
      resolvedSalonId = salon.id;
    }

    const customer = await Customer.create({
      salon_id: resolvedSalonId,
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      password: input.password,
      profile_image: input.profile_image || null,
      is_active: true,
    });

    const accessToken = TokenUtil.generateAccessToken({
      id: customer.id,
      email: customer.email,
      role: 'customer',
      salon_id: customer.salon_id ?? null,
    });

    const refreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: refreshTokenString,
      user_type: 'customer',
      user_id: customer.id,
      salon_id: customer.salon_id ?? null,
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

    const customer = await Customer.findOne({ where: { email: normalizedEmail } });
    if (!customer) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!customer.is_active) {
      throw new ForbiddenError('Your account has been deactivated. Please contact support.');
    }

    const isPasswordValid = await customer.comparePassword(input.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!PasswordUtil.isBcryptHash(customer.password)) {
      customer.password = input.password;
      await customer.save();
    }

    const accessToken = TokenUtil.generateAccessToken({
      id: customer.id,
      email: customer.email,
      role: 'customer',
      salon_id: customer.salon_id ?? null,
    });

    const refreshTokenString = TokenUtil.generateRefreshTokenString();
    await RefreshToken.create({
      token: refreshTokenString,
      user_type: 'customer',
      user_id: customer.id,
      salon_id: customer.salon_id ?? null,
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

    return sequelize.transaction(async (t) => {
      const storedToken = await RefreshToken.findOne({
        where: {
          token: tokenString,
          user_type: 'customer',
          is_revoked: false,
        },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!storedToken || !storedToken.isValid()) {
        throw new UnauthorizedError('Refresh token is invalid, expired, or revoked');
      }

      const customer = await Customer.findByPk(storedToken.user_id, { transaction: t });
      if (!customer || !customer.is_active) {
        throw new UnauthorizedError('Customer account is no longer active');
      }

      storedToken.is_revoked = true;
      await storedToken.save({ transaction: t });

      const newAccessToken = TokenUtil.generateAccessToken({
        id: customer.id,
        email: customer.email,
        role: 'customer',
        salon_id: customer.salon_id ?? null,
      });

      const newRefreshTokenString = TokenUtil.generateRefreshTokenString();
      await RefreshToken.create(
        {
          token: newRefreshTokenString,
          user_type: 'customer',
          user_id: customer.id,
          salon_id: customer.salon_id ?? null,
          expires_at: TokenUtil.getRefreshTokenExpiry(30),
          is_revoked: false,
        },
        { transaction: t }
      );

      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshTokenString,
      };
    });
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
