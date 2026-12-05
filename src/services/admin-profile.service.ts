import { Admin } from '../models';
import { NotFoundError, BadRequestError, ConflictError } from '../utils/errors';

export interface UpdateAdminProfileInput {
  name?: string;
  email?: string;
}

export class AdminProfileService {
  /**
   * Retrieves profile details for the authenticated admin user.
   */
  public async getProfile(adminId: number): Promise<Record<string, unknown>> {
    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      throw new NotFoundError('Admin account not found');
    }
    return admin.toJSON();
  }

  /**
   * Updates admin profile name or email address with uniqueness validation.
   */
  public async updateProfile(
    adminId: number,
    input: UpdateAdminProfileInput
  ): Promise<Record<string, unknown>> {
    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      throw new NotFoundError('Admin account not found');
    }

    if (input.email && input.email.trim().toLowerCase() !== admin.email) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = await Admin.findOne({ where: { email: normalizedEmail } });
      if (existing) {
        throw new ConflictError('This email is already registered to another admin');
      }
      admin.email = normalizedEmail;
    }

    if (input.name) admin.name = input.name.trim();

    await admin.save();
    return admin.toJSON();
  }

  /**
   * Securely updates admin password after verifying current password.
   */
  public async changePassword(
    adminId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      throw new NotFoundError('Admin account not found');
    }

    const isValid = await admin.comparePassword(currentPassword);
    if (!isValid) {
      throw new BadRequestError('Current admin password provided is incorrect');
    }

    if (newPassword.length < 6) {
      throw new BadRequestError('New password must be at least 6 characters');
    }

    admin.password = newPassword;
    await admin.save(); // Model hook will hash the new password

    return { message: 'Admin password updated successfully' };
  }
}

export default new AdminProfileService();

