import type { NextRequest } from 'next/server';

import { getConfig } from '@/src/shared/infrastructure/config/env';
import { toHttpResponse } from '@/src/shared/infrastructure/http/HttpErrorMapper';

export type ApiHandler<TContext = unknown> = (
  request: NextRequest,
  context: TContext,
) => Promise<Response> | Response;

function corsHeaders(request: NextRequest): Record<string, string> {
  const allowed = getConfig()
    .CORS_ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const origin = request.headers.get('origin');
  const allowOrigin = allowed.includes('*') ? '*' : origin && allowed.includes(origin) ? origin : null;

  if (!allowOrigin) return {};

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Device-Key, If-None-Match',
    'Access-Control-Expose-Headers': 'ETag, Content-Range, Accept-Ranges',
    'Access-Control-Max-Age': '600',
    ...(allowOrigin === '*' ? {} : { Vary: 'Origin' }),
  };
}

/**
 * Envuelve un route handler: centraliza el manejo de errores y las cabeceras
 * CORS para que los controladores solo se ocupen del caso de uso.
 */
export function withApiHandler<TContext = unknown>(handler: ApiHandler<TContext>): ApiHandler<TContext> {
  return async (request, context) => {
    let response: Response;

    try {
      response = await handler(request, context);
    } catch (error) {
      response = toHttpResponse(error);
    }

    try {
      for (const [key, value] of Object.entries(corsHeaders(request))) {
        response.headers.set(key, value);
      }
    } catch {
      // Sin configuracion valida no se agregan cabeceras CORS.
    }

    return response;
  };
}
