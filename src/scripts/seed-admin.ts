import { env } from '../config/env';
import { connectDatabase, disconnectDatabase } from '../database';
import { Admin } from '../models';

async function seedInitialAdmin(): Promise<void> {
  const name = env.INITIAL_ADMIN_NAME?.trim();
  const email = env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.INITIAL_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      'Set INITIAL_ADMIN_NAME, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD in your local .env before running this command.'
    );
  }

  if (name.length < 2 || password.length < 6) {
    throw new Error('Admin name must be at least 2 characters and password at least 6 characters.');
  }

  try {
    await connectDatabase();

    const existingAdmin = await Admin.findOne({ where: { email } });
    if (existingAdmin) {
      console.log(`Admin account ${email} already exists; no changes were made.`);
      return;
    }

    const admin = await Admin.create({
      name,
      email,
      password,
      role: 'super_admin',
      is_active: true,
    });

    console.log(`Initial super admin created for ${admin.email}.`);
  } finally {
    await disconnectDatabase();
  }
}

seedInitialAdmin().catch((error: unknown) => {
  console.error('[Admin Seed Error]', error);
  process.exitCode = 1;
});
