import 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: number;
      email: string;
      role: 'customer' | 'admin' | 'super_admin' | 'manager';
    };
  }
}

