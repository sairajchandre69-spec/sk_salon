import bcrypt from 'bcrypt';
import { env } from '../config/env';

export class PasswordUtil {
  /**
   * Hash a plain-text password using bcrypt.
   * @param plainText The plain-text password to hash
   * @returns Hashed password string
   */
  public static async hash(plainText: string): Promise<string> {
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
    return bcrypt.compare(plainText, hashed);
  }
}

export default PasswordUtil;

