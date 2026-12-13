import { Op } from 'sequelize';
import { env } from '../config/env';

export interface PaginationParams {
  page?: number | string;
  limit?: number | string;
}

export interface NormalizedPagination {
  page: number;
  limit: number;
  offset: number;
}

/**
 * Normalizes page and limit query parameters safely.
 */
export function normalizePagination(params: PaginationParams = {}): NormalizedPagination {
  const rawPage = Number(params.page);
  const rawLimit = Number(params.limit);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, Math.floor(rawLimit)) : 10;
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

/**
 * Returns case-insensitive LIKE operator for current database dialect.
 */
export function getLikeOperator(): typeof Op.iLike | typeof Op.like {
  return env.DB_DIALECT === 'postgres' ? Op.iLike : Op.like;
}

/**
 * Parses a positive integer route/query ID or returns null if invalid.
 */
export function parsePositiveInt(value: string | number | undefined): number | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}
