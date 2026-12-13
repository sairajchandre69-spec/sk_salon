import { env } from '../config/env';
import { Admin } from '../models';

/**
 * Ensures an initial platform Super Admin exists when bootstrap environment variables are configured.
 * Idempotent: never creates duplicate super admins and never logs passwords.
 */
export async function ensureInitialAdmin(requireConfiguration = false): Promise<void> {
  const name = env.INITIAL_SUPER_ADMIN_NAME?.trim();
  const email = env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.INITIAL_SUPER_ADMIN_PASSWORD;

  if (!name && !email && !password) {
    if (requireConfiguration) {
      throw new Error(
        'Set INITIAL_SUPER_ADMIN_NAME, INITIAL_SUPER_ADMIN_EMAIL, and INITIAL_SUPER_ADMIN_PASSWORD before running this command.'
      );
    }
    return;
  }

  if (!name || !email || !password) {
    throw new Error(
      'INITIAL_SUPER_ADMIN_NAME, INITIAL_SUPER_ADMIN_EMAIL, and INITIAL_SUPER_ADMIN_PASSWORD must all be set.'
    );
  }

  if (name.length < 2 || password.length < 6) {
    throw new Error('Super Admin name must be at least 2 characters and password at least 6 characters.');
  }

  const existingSuperAdmin = await Admin.findOne({ where: { role: 'super_admin' } });
  if (existingSuperAdmin) {
    console.log(`Super Admin account already exists (${existingSuperAdmin.email}); no changes were made.`);
    return;
  }

  const existingByEmail = await Admin.findOne({ where: { email } });
  if (existingByEmail) {
    console.log(`Admin account ${email} already exists; no changes were made.`);
    return;
  }

  const admin = await Admin.create({
    salon_id: null,
    name,
    email,
    password,
    role: 'super_admin',
    is_active: true,
  });

  console.log(`Initial super admin created for ${admin.email}.`);
}
