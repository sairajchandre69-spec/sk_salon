import fastify, { FastifyInstance, FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { env } from './config/env';
import appRoutes from './routes';
import { ResponseUtil } from './utils/response';

/**
 * Builds and configures Fastify application instance.
 */
export function buildApp(): FastifyInstance {
  const app = fastify({
    logger: env.NODE_ENV === 'development' ? { level: 'info' } : { level: 'warn' },
    trustProxy: true,
  });

  // 1. Security, Rate Limiting & CORS Plugins
  app.register(helmet, {
    contentSecurityPolicy: false,
  });

  app.register(rateLimit, {
    global: false,
    max: env.AUTH_RATE_LIMIT_MAX,
    timeWindow: env.AUTH_RATE_LIMIT_WINDOW,
    errorResponseBuilder: (_request, context) => ({
      success: false,
      message: `Too many requests. Please try again in ${context.after}.`,
      data: null,
    }),
  });

  app.register(cors, {
    origin:
      env.CORS_ORIGIN === '*'
        ? true
        : env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
    credentials: true,
  });

  // 2. Health check route
  app.get('/health', async (_request, reply) => {
    return reply.status(200).send({
      status: 'healthy',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  });

  // 3. Register All Application Routes under /api prefix
  app.register(appRoutes, { prefix: '/api' });

  // 4. Centralized Not Found Handler
  app.setNotFoundHandler((request, reply) => {
    return ResponseUtil.error(
      reply,
      `Route '${request.method} ${request.url}' not found`,
      404
    );
  });

  // 5. Centralized Error Handler
  app.setErrorHandler((error: FastifyError, _request: FastifyRequest, reply: FastifyReply) => {
    if (error.validation) {
      const validationMessage = error.validation
        .map((err) => `${err.instancePath ? err.instancePath + ' ' : ''}${err.message}`)
        .join(', ');
      return ResponseUtil.error(reply, `Validation Error: ${validationMessage}`, 400);
    }

    const statusCode = error.statusCode || 500;
    const message =
      statusCode === 500 && env.NODE_ENV === 'production'
        ? 'Internal server error'
        : error.message || 'Something went wrong';

    return ResponseUtil.error(reply, message, statusCode);
  });

  return app;
}

export default buildApp;
