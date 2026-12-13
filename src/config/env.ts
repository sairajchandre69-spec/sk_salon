import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export type DbDialect = 'postgres' | 'mysql';

const dbDialect: DbDialect =
  process.env.DB_DIALECT === 'mysql' ? 'mysql' : 'postgres';

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET?.trim() || '';

if (
  nodeEnv === 'production' &&
  (!jwtSecret ||
    jwtSecret.length < 32 ||
    jwtSecret === 'fallback_secret_key_change_in_production' ||
    jwtSecret === 'your_super_secret_jwt_key_at_least_32_characters_long')
) {
  throw new Error(
    'JWT_SECRET must be set to a strong secret of at least 32 characters in production.'
  );
}

export const env = {
  NODE_ENV: nodeEnv,
  PORT: parseInt(process.env.PORT || '5000', 10) || 5000,
  HOST: process.env.HOST || '0.0.0.0',

  // Database
  DATABASE_URL: process.env.DATABASE_URL || '',
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: parseInt(process.env.DB_PORT || (dbDialect === 'postgres' ? '5432' : '3306'), 10),
  DB_NAME: process.env.DB_NAME || 'postgres',
  DB_USER: process.env.DB_USER || 'postgres',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_DIALECT: dbDialect,
  DB_SSL:
    process.env.DB_SSL === 'true' ||
    (process.env.DB_HOST || '').includes('supabase') ||
    (process.env.DATABASE_URL || '').includes('supabase'),
  DB_SYNC: process.env.DB_SYNC === 'true',
  DB_LOGGING: process.env.DB_LOGGING === 'true',
  DB_POOL_MAX: parseInt(process.env.DB_POOL_MAX || '10', 10),
  DB_POOL_MIN: parseInt(process.env.DB_POOL_MIN || '0', 10),
  DB_POOL_ACQUIRE: parseInt(process.env.DB_POOL_ACQUIRE || '30000', 10),
  DB_POOL_IDLE: parseInt(process.env.DB_POOL_IDLE || '10000', 10),

  // JWT
  JWT_SECRET: jwtSecret || 'dev_only_fallback_secret_do_not_use_in_production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  // One-time initial super admin bootstrap (supports INITIAL_SUPER_ADMIN_* and legacy INITIAL_ADMIN_*)
  INITIAL_SUPER_ADMIN_NAME:
    process.env.INITIAL_SUPER_ADMIN_NAME || process.env.INITIAL_ADMIN_NAME,
  INITIAL_SUPER_ADMIN_EMAIL:
    process.env.INITIAL_SUPER_ADMIN_EMAIL || process.env.INITIAL_ADMIN_EMAIL,
  INITIAL_SUPER_ADMIN_PASSWORD:
    process.env.INITIAL_SUPER_ADMIN_PASSWORD || process.env.INITIAL_ADMIN_PASSWORD,
  INITIAL_ADMIN_NAME: process.env.INITIAL_ADMIN_NAME,
  INITIAL_ADMIN_EMAIL: process.env.INITIAL_ADMIN_EMAIL,
  INITIAL_ADMIN_PASSWORD: process.env.INITIAL_ADMIN_PASSWORD,

  // Security
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10),
  AUTH_RATE_LIMIT_MAX: parseInt(process.env.AUTH_RATE_LIMIT_MAX || '30', 10),
  AUTH_RATE_LIMIT_WINDOW: process.env.AUTH_RATE_LIMIT_WINDOW || '1 minute',

  // CORS
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
} as const;

export type Environment = typeof env;
