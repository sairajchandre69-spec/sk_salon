import { connectDatabase, disconnectDatabase } from '../database';
import { runMultiSalonMigration } from '../database/migrate';
import { sequelize } from '../models';

async function runMigration(): Promise<void> {
  try {
    await connectDatabase();
    await runMultiSalonMigration();
    await sequelize.sync({ alter: false });
    console.log('[Migration]: Multi-salon database migration completed successfully.');
  } finally {
    await disconnectDatabase();
  }
}

runMigration().catch((error: unknown) => {
  console.error('[Migration Error]', error);
  process.exitCode = 1;
});
