import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { env } from '../config/env';

const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export class PasswordUtil {
  /**
   * Checks whether a string is already a valid bcrypt hash (prevents double-hashing).
   */
  public static isBcryptHash(value: string): boolean {
    return typeof value === 'string' && BCRYPT_HASH_REGEX.test(value);
  }

  /**
   * Constant-time comparison for legacy plaintext password migration only.
   */
  public static safePlaintextCompare(plainText: string, stored: string): boolean {
    if (!plainText || !stored) return false;
    const a = Buffer.from(plainText, 'utf8');
    const b = Buffer.from(stored, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  /**
   * Hash a plain-text password using bcrypt.
   * @param plainText The plain-text password to hash
   * @returns Hashed password string
   */
  public static async hash(plainText: string): Promise<string> {
    if (PasswordUtil.isBcryptHash(plainText)) {
      return plainText;
    }
    const saltRounds = env.BCRYPT_SALT_ROUNDS || 10;
    return bcrypt.hash(plainText, saltRounds);
  }

  /**
   * Compare a candidate plain-text password with an existing bcrypt hash.
   * @param plainText The plain-text password attempt
   * @param hashed The stored bcrypt hash
   * @returns Boolean indicating if match is valid
   */
  public static async compare(plainText: string, hashed: string): Promise<boolean> {
    if (!plainText || !hashed) return false;
    return bcrypt.compare(plainText, hashed);
  }
}

export default PasswordUtil;
