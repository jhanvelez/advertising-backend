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

  console.error('[http] error no controlado', error);
  return failure(500, 'INTERNAL_SERVER_ERROR', 'Ocurrio un error inesperado en el servidor');
}
