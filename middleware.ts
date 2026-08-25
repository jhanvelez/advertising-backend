import { NextResponse, type NextRequest } from 'next/server';

import { buildCorsHeaders } from '@/src/shared/infrastructure/http/cors';

/**
 * Responde el preflight CORS de /api/*.
 *
 * Sin esto Next contesta el OPTIONS automaticamente con 204 y solo la cabecera
 * `Allow`, sin `Access-Control-Allow-Origin`: el navegador aborta la peticion
 * real y el cliente ve un fallo de red generico. Los route handlers nunca se
 * ejecutan para OPTIONS, asi que la cabecera tiene que ponerse aqui.
 */
export function middleware(request: NextRequest) {
  if (request.method !== 'OPTIONS') return NextResponse.next();

  const response = new NextResponse(null, { status: 204 });

  try {
    for (const [key, value] of Object.entries(buildCorsHeaders(request.headers.get('origin')))) {
      response.headers.set(key, value);
    }
  } catch {
    // Sin configuracion valida no se agregan cabeceras CORS.
  }

  return response;
}

export const config = {
  matcher: '/api/:path*',
  runtime: 'nodejs',
};
