import { DomainError, type DomainErrorKind } from './DomainError';

export { DomainError, type DomainErrorKind };

/** Datos de entrada invalidos segun las reglas del dominio. */
export class ValidationError extends DomainError {
  readonly kind = 'validation' as const;
  readonly code: string;

  constructor(message: string, details?: Record<string, unknown>, code = 'VALIDATION_ERROR') {
    super(message, details);
    this.code = code;
  }
}

/** El recurso solicitado no existe (o fue eliminado). */
export class NotFoundError extends DomainError {
  readonly kind = 'not_found' as const;
  readonly code: string;

  constructor(resource: string, identifier?: string) {
    super(
      identifier
        ? `${resource} con identificador "${identifier}" no existe`
        : `${resource} no existe`,
      identifier ? { resource, identifier } : { resource },
    );
    this.code = `${resource.toUpperCase().replace(/\s+/g, '_')}_NOT_FOUND`;
  }
}

/** Choca con una invariante de unicidad o con el estado actual del recurso. */
export class ConflictError extends DomainError {
  readonly kind = 'conflict' as const;
  readonly code: string;

  constructor(message: string, code = 'CONFLICT', details?: Record<string, unknown>) {
    super(message, details);
    this.code = code;
  }
}

/** Falta autenticacion o las credenciales no son validas. */
export class UnauthorizedError extends DomainError {
  readonly kind = 'unauthorized' as const;
  readonly code: string;

  constructor(message = 'Credenciales invalidas', code = 'UNAUTHORIZED') {
    super(message);
    this.code = code;
  }
}

/** Autenticado, pero sin permisos suficientes. */
export class ForbiddenError extends DomainError {
  readonly kind = 'forbidden' as const;
  readonly code: string;

  constructor(message = 'No tiene permisos para ejecutar esta accion', code = 'FORBIDDEN') {
    super(message);
    this.code = code;
  }
}

/** La operacion es sintacticamente valida pero viola una regla de negocio. */
export class BusinessRuleError extends DomainError {
  readonly kind = 'unprocessable' as const;
  readonly code: string;

  constructor(message: string, code = 'BUSINESS_RULE_VIOLATION', details?: Record<string, unknown>) {
    super(message, details);
    this.code = code;
  }
}

/** El cuerpo de la peticion supera el maximo permitido. */
export class PayloadTooLargeError extends DomainError {
  readonly kind = 'payload_too_large' as const;
  readonly code: string;

  constructor(message: string, code = 'PAYLOAD_TOO_LARGE', details?: Record<string, unknown>) {
    super(message, details);
    this.code = code;
  }
}
