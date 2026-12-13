import { env } from '../config/env';
import { Admin } from '../models';
import { PasswordUtil } from '../utils/password';

export interface EnsureInitialAdminOptions {
  /** Throw if Super Admin bootstrap env vars are missing */
  requireConfiguration?: boolean;
  /** Explicitly synchronize name, active state, and password of an existing matching super_admin */
  syncExisting?: boolean;
}

/**
 * Ensures the configured Super Admin account exists and satisfies security policy.
 *
 * Safe Seed Policy:
 * - Looks up strictly by normalized configured email (never modifies unrelated admins).
 * - If no account exists with that email, creates it with role='super_admin', salon_id=null, is_active=true.
 * - If a super_admin with that email already exists:
 *     - On explicit seed (`syncExisting: true`): updates name, active state, salon_id=null, and password if changed.
 *     - On server startup (`syncExisting: false`): leaves valid bcrypt password intact; migrates plaintext to bcrypt if needed.
 * - If an account with that email exists under a non-super_admin role:
 *     - Never silently overwrites or promotes unless SEED_SUPER_ADMIN_PROMOTE=true during explicit seed.
 */
export async function ensureInitialAdmin(
  options: boolean | EnsureInitialAdminOptions = false
): Promise<void> {
  const opts: EnsureInitialAdminOptions =
    typeof options === 'boolean' ? { requireConfiguration: options } : options;

  const requireConfiguration = Boolean(opts.requireConfiguration);
  const syncExisting = Boolean(opts.syncExisting);

  const name = env.INITIAL_SUPER_ADMIN_NAME?.trim();
  const email = env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = env.INITIAL_SUPER_ADMIN_PASSWORD;

  if (!name && !email && !password) {
    if (requireConfiguration) {
      throw new Error(
        'Set INITIAL_SUPER_ADMIN_NAME, INITIAL_SUPER_ADMIN_EMAIL, and INITIAL_SUPER_ADMIN_PASSWORD (or INITIAL_ADMIN_*) before running this command.'
      );
    }
    return;
  }

  if (!name || !email || !password) {
    throw new Error(
      'INITIAL_SUPER_ADMIN_NAME, INITIAL_SUPER_ADMIN_EMAIL, and INITIAL_SUPER_ADMIN_PASSWORD (or INITIAL_ADMIN_*) must all be set.'
    );
  }

  if (name.length < 2 || password.length < 6) {
    throw new Error('Super Admin name must be at least 2 characters and password at least 6 characters.');
  }

  const existingByEmail = await Admin.findOne({ where: { email } });

  if (!existingByEmail) {
    const admin = await Admin.create({
      salon_id: null,
      name,
      email,
      password,
      role: 'super_admin',
      is_active: true,
    });
    console.log(`[Seed]: Initial super_admin created for ${admin.email}.`);
    return;
  }

  if (existingByEmail.role !== 'super_admin') {
    const allowPromote = syncExisting && process.env.SEED_SUPER_ADMIN_PROMOTE === 'true';
    if (!allowPromote) {
      const msg = `[Seed Warning]: Account ${email} already exists with role '${existingByEmail.role}'. Unrelated admin account was left unchanged. Set SEED_SUPER_ADMIN_PROMOTE=true during explicit seed to promote it.`;
      if (requireConfiguration) {
        throw new Error(msg);
      }
      console.warn(msg);
      return;
    }

    existingByEmail.role = 'super_admin';
    existingByEmail.salon_id = null;
    existingByEmail.is_active = true;
    existingByEmail.name = name;
    existingByEmail.password = password;
    await existingByEmail.save();
    console.log(`[Seed]: Account ${existingByEmail.email} explicitly promoted to super_admin.`);
    return;
  }

  // Existing super_admin with matching email
  let updated = false;

  if (existingByEmail.salon_id !== null) {
    existingByEmail.salon_id = null;
    updated = true;
  }

  if (!PasswordUtil.isBcryptHash(existingByEmail.password)) {
    const matchesLegacy = await existingByEmail.comparePassword(password);
    if (matchesLegacy || syncExisting) {
      existingByEmail.password = password;
      updated = true;
    }
  }

  if (syncExisting) {
    if (existingByEmail.name !== name) {
      existingByEmail.name = name;
      updated = true;
    }
    if (!existingByEmail.is_active) {
      existingByEmail.is_active = true;
      updated = true;
    }
    const passwordMatches = await existingByEmail.comparePassword(password);
    if (!passwordMatches) {
      existingByEmail.password = password;
      updated = true;
    }
  }

  if (updated) {
    await existingByEmail.save();
    console.log(`[Seed]: Super Admin account ${existingByEmail.email} synchronized safely.`);
  } else {
    console.log(`[Seed]: Super Admin account ${existingByEmail.email} already exists and is up to date.`);
  }
}
