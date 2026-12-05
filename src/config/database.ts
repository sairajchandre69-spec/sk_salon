import { Sequelize, Options } from 'sequelize';
import { env } from './env';

const commonOptions: Options = {
  dialect: env.DB_DIALECT,
  logging: env.DB_LOGGING ? (msg) => console.log(`[Sequelize SQL]: ${msg}`) : false,
  pool: {
    max: env.DB_POOL_MAX,
    min: env.DB_POOL_MIN,
    acquire: env.DB_POOL_ACQUIRE,
    idle: env.DB_POOL_IDLE,
  },
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true,
    ...(env.DB_DIALECT === 'mysql'
      ? {
          engine: 'InnoDB',
          charset: 'utf8mb4',
          collate: 'utf8mb4_unicode_ci',
        }
      : {}),
  },
  ...(env.DB_DIALECT === 'postgres' && env.DB_SSL
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
      }
    : {}),
};

export const sequelize = env.DATABASE_URL
  ? new Sequelize(env.DATABASE_URL, commonOptions)
  : new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
      ...commonOptions,
      host: env.DB_HOST,
      port: env.DB_PORT,
    });

export default sequelize;
