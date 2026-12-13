import { sequelize } from '../models';
import { env } from '../config/env';
import { runMultiSalonMigration } from './migrate';

/**
 * Initializes and tests connection to the database, safely migrating and synchronizing models.
 */
export async function connectDatabase(): Promise<void> {
  try {
    await sequelize.authenticate();
    const target = env.DATABASE_URL
      ? 'DATABASE_URL'
      : `"${env.DB_NAME}" at ${env.DB_HOST}:${env.DB_PORT}`;
    console.log(`[Database]: ${env.DB_DIALECT.toUpperCase()} connection established successfully to ${target}.`);

    if (env.NODE_ENV === 'development' || env.DB_SYNC) {
      await runMultiSalonMigration();
      await sequelize.sync({ alter: false });
      console.log('[Database]: Multi-salon schema verified and Sequelize models synchronized successfully.');
    }
  } catch (error) {
    console.error(`[Database Error]: Unable to connect to ${env.DB_DIALECT} database:`, error);
    throw error;
  }
}

/**
 * Gracefully closes database connection pool.
 */
export async function disconnectDatabase(): Promise<void> {
  try {
    await sequelize.close();
    console.log(`[Database]: ${env.DB_DIALECT.toUpperCase()} connection pool closed.`);
  } catch (error) {
    console.error('[Database Error]: Error closing database connection:', error);
  }
}

export { sequelize };
export default connectDatabase;
