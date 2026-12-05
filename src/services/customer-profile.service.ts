import { Customer } from '../models';
import { NotFoundError, BadRequestError, ConflictError } from '../utils/errors';

export interface UpdateCustomerProfileInput {
  name?: string;
  phone?: string;
  email?: string;
  profile_image?: string | null;
}

export class CustomerProfileService {
  /**
   * Retrieves profile information for the authenticated customer.
   */
  public async getProfile(customerId: number): Promise<Record<string, unknown>> {
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new NotFoundError('Customer account not found');
    }
    return customer.toJSON();
  }

  /**
   * Updates customer profile fields with validation and uniqueness checks.
   */
  public async updateProfile(
    customerId: number,
    input: UpdateCustomerProfileInput
  ): Promise<Record<string, unknown>> {
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new NotFoundError('Customer account not found');
    }

    // Handle email change if provided
    if (input.email && input.email.trim().toLowerCase() !== customer.email) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await Customer.findOne({ where: { email: normalizedEmail } });
      if (existing) {
        throw new ConflictError('This email is already in use by another account');
      }
      customer.email = normalizedEmail;
    }

    if (input.name) customer.name = input.name.trim();
    if (input.phone) customer.phone = input.phone.trim();
    if (input.profile_image !== undefined) customer.profile_image = input.profile_image;

    await customer.save();
    return customer.toJSON();
  }

  /**
   * Securely updates customer account password after verifying old password.
   */
  public async changePassword(
    customerId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new NotFoundError('Customer account not found');
    }

    const isValid = await customer.comparePassword(currentPassword);
    if (!isValid) {
      throw new BadRequestError('Current password provided is incorrect');
    }

    if (newPassword.length < 6) {
      throw new BadRequestError('New password must be at least 6 characters');
    }

    customer.password = newPassword;
    await customer.save(); // Model hook will hash the new password

    return { message: 'Password updated successfully' };
  }
}

export default new CustomerProfileService();

