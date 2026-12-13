import { connectDatabase, disconnectDatabase } from '../database';
import { ensureInitialAdmin } from '../services/initial-admin.service';

async function seedInitialAdmin(): Promise<void> {
  try {
    await connectDatabase();
    await ensureInitialAdmin({ requireConfiguration: true, syncExisting: true });
  } finally {
    await disconnectDatabase();
  }
}

seedInitialAdmin().catch((error: unknown) => {
  console.error('[Admin Seed Error]', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
