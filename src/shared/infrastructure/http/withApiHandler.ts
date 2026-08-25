import type { NextRequest } from 'next/server';

import { buildCorsHeaders } from '@/src/shared/infrastructure/http/cors';
import { toHttpResponse } from '@/src/shared/infrastructure/http/HttpErrorMapper';

export type ApiHandler<TContext = unknown> = (
  request: NextRequest,
  context: TContext,
) => Promise<Response> | Response;

/**
 * Envuelve un route handler: centraliza el manejo de errores y las cabeceras
 * CORS para que los controladores solo se ocupen del caso de uso.
 *
 * El preflight OPTIONS no pasa por aqui (Next lo responde antes de llegar al
 * handler): de eso se encarga `middleware.ts`.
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
      for (const [key, value] of Object.entries(buildCorsHeaders(request.headers.get('origin')))) {
        response.headers.set(key, value);
      }
    } catch {
      // Sin configuracion valida no se agregan cabeceras CORS.
    }

    return response;
  };
}
