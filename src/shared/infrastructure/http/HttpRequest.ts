import type { NextRequest } from 'next/server';
import type { ZodType } from 'zod';

import { ValidationError } from '@/src/shared/domain/errors';

/** Lee y valida el cuerpo JSON de la peticion contra un esquema Zod. */
export async function parseJsonBody<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError('El cuerpo de la peticion debe ser JSON valido', undefined, 'MALFORMED_JSON');
  }

  return schema.parse(raw);
}

/** Valida los query params contra un esquema Zod (todos llegan como string). */
export function parseQuery<T>(request: NextRequest, schema: ZodType<T>): T {
  const params: Record<string, string | string[]> = {};

  for (const key of new Set(request.nextUrl.searchParams.keys())) {
    const values = request.nextUrl.searchParams.getAll(key);
    params[key] = values.length > 1 ? values : values[0];
  }

  return schema.parse(params);
}

/** Extrae el token Bearer del encabezado Authorization. */
export function extractBearerToken(request: NextRequest): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;

  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null;

  return token.trim();
}

/** Llave de dispositivo enviada por el reproductor Electron. */
export function extractDeviceKey(request: NextRequest): string | null {
  const header = request.headers.get('x-device-key');
  if (header && header.trim()) return header.trim();

  const authorization = request.headers.get('authorization');
  if (authorization?.toLowerCase().startsWith('device ')) {
    return authorization.slice('device '.length).trim() || null;
  }

  return null;
}
