/**
 * Base de todos los errores de negocio.
 *
 * El dominio no conoce HTTP: cada error expone un `kind` semantico y la capa
 * de infraestructura (HttpErrorMapper) lo traduce a un status code.
 */
export type DomainErrorKind =
  | 'validation'
  | 'not_found'
  | 'conflict'
  | 'unauthorized'
  | 'forbidden'
  | 'unprocessable'
  | 'payload_too_large';

export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
  abstract readonly code: string;

  readonly details?: Record<string, unknown>;

  protected constructor(message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}
