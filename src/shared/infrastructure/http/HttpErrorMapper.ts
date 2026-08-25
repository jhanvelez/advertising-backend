import { randomUUID } from 'node:crypto';

import { ZodError } from 'zod';

import { DomainError, type DomainErrorKind } from '@/src/shared/domain/errors';
import { failure } from '@/src/shared/infrastructure/http/ApiResponse';

const STATUS_BY_KIND: Record<DomainErrorKind, number> = {
  validation: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  unprocessable: 422,
  payload_too_large: 413,
};

/** SQLSTATE / errno de `pg` que describen un entorno mal aprovisionado, no un bug. */
const INFRASTRUCTURE_FAILURES: Record<string, { code: string; message: string }> = {
  // El pool conecta, pero el esquema no existe: faltan las migraciones.
  '42P01': {
    code: 'DATABASE_NOT_MIGRATED',
    message: 'La base de datos esta conectada pero le falta el esquema. Ejecute las migraciones (npm run db:migrate).',
  },
  '42703': {
    code: 'DATABASE_NOT_MIGRATED',
    message: 'El esquema de la base de datos esta desactualizado. Ejecute las migraciones (npm run db:migrate).',
  },
  '3D000': { code: 'DATABASE_UNAVAILABLE', message: 'La base de datos indicada en DATABASE_URL no existe.' },
  '28P01': { code: 'DATABASE_UNAVAILABLE', message: 'Credenciales invalidas en DATABASE_URL.' },
  '42501': { code: 'DATABASE_UNAVAILABLE', message: 'El usuario de DATABASE_URL no tiene permisos sobre el esquema.' },
  ECONNREFUSED: { code: 'DATABASE_UNAVAILABLE', message: 'No hay ningun PostgreSQL escuchando en DATABASE_URL.' },
  ENOTFOUND: { code: 'DATABASE_UNAVAILABLE', message: 'No se resuelve el host de DATABASE_URL.' },
  ETIMEDOUT: { code: 'DATABASE_UNAVAILABLE', message: 'Tiempo de espera agotado al conectar con PostgreSQL.' },
};

function sqlStateOf(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' ? code : null;
}

/** Traduce cualquier excepcion de las capas internas a una respuesta HTTP. */
export function toHttpResponse(error: unknown) {
  if (error instanceof DomainError) {
    return failure(STATUS_BY_KIND[error.kind], error.code, error.message, error.details);
  }

  if (error instanceof ZodError) {
    return failure(400, 'VALIDATION_ERROR', 'La peticion contiene datos invalidos', {
      issues: error.issues.map((issue) => ({
        field: issue.path.join('.') || '(raiz)',
        message: issue.message,
        code: issue.code,
      })),
    });
  }

  if (error instanceof SyntaxError) {
    return failure(400, 'MALFORMED_JSON', 'El cuerpo de la peticion no es JSON valido');
  }

  // Un `errorId` correlaciona lo que ve el cliente con la linea del log del
  // servidor: sin el, un 500 opaco obliga a adivinar desde el frontend.
  const errorId = randomUUID();
  const sqlState = sqlStateOf(error);
  const infrastructure = sqlState ? INFRASTRUCTURE_FAILURES[sqlState] : undefined;

  if (infrastructure) {
    console.error(`[http] ${infrastructure.code} (${sqlState}) errorId=${errorId}`, error);

    // 503: el servicio no puede atender hasta que se corrija el entorno.
    const response = failure(503, infrastructure.code, infrastructure.message, { errorId, sqlState });
    response.headers.set('X-Error-Id', errorId);
    return response;
  }

  console.error(`[http] error no controlado errorId=${errorId}`, error);

  const response = failure(500, 'INTERNAL_SERVER_ERROR', 'Ocurrio un error inesperado en el servidor', {
    errorId,
  });
  response.headers.set('X-Error-Id', errorId);
  return response;
}
