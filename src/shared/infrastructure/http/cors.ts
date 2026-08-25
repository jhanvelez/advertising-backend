import { getConfig } from '@/src/shared/infrastructure/config/env';

/**
 * Cabeceras CORS derivadas de CORS_ALLOWED_ORIGINS ("*" o lista separada por comas).
 * Vive aparte de `withApiHandler` porque el preflight OPTIONS lo resuelve el
 * middleware: Next responde los OPTIONS por su cuenta y nunca llega al handler.
 */
export function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = getConfig()
    .CORS_ALLOWED_ORIGINS.split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  const allowOrigin = allowed.includes('*') ? '*' : origin && allowed.includes(origin) ? origin : null;

  if (!allowOrigin) return {};

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Device-Key, If-None-Match',
    'Access-Control-Expose-Headers': 'ETag, Content-Range, Accept-Ranges, X-Error-Id',
    'Access-Control-Max-Age': '600',
    ...(allowOrigin === '*' ? {} : { Vary: 'Origin' }),
  };
}
