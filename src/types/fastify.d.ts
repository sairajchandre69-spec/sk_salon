import 'fastify';

export type AuthenticatedRole =
  | 'customer'
  | 'super_admin'
  | 'salon_admin'
  | 'admin'
  | 'manager';

declare module 'fastify' {
  interface FastifyRequest {
    user?: {
      id: number;
      email: string;
      role: AuthenticatedRole;
      salon_id: number | null;
    };
  }
}
