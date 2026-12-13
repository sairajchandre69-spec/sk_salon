import { buildApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './database';
import { ensureInitialAdmin } from './services/initial-admin.service';

async function bootstrap(): Promise<void> {
  const app = buildApp();

  try {
    // 1. Establish database connection & sync models
    await connectDatabase();

    // 2. Create the initial admin if bootstrap credentials are configured
    await ensureInitialAdmin();

    // 3. Start HTTP server
    await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    console.log(`====================================================`);
    console.log(` Service Booking Management Backend is live!`);
    console.log(` HTTP Server running at: http://${env.HOST}:${env.PORT}`);
    console.log(` API Base URL:          http://${env.HOST}:${env.PORT}/api`);
    console.log(` Health Check:          http://${env.HOST}:${env.PORT}/health`);
    console.log(` Environment:           ${env.NODE_ENV}`);
    console.log(`====================================================`);
  } catch (error) {
    console.error('Fatal startup error:', error);
    process.exit(1);
  }

  // Graceful shutdown handling
  const shutdown = async (signal: string) => {
    console.log(`\n[Server]: Received ${signal}. Shutting down gracefully...`);
    try {
      await app.close();
      await disconnectDatabase();
      console.log('[Server]: Successfully closed HTTP server and database pool.');
      process.exit(0);
    } catch (err) {
      console.error('[Server]: Error during graceful shutdown:', err);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();

