import { ValidationError } from '@/src/shared/domain/errors';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** Correo normalizado en minusculas: es la credencial de acceso. */
export class Email {
  readonly value: string;

  constructor(value: string) {
    const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';

    if (!normalized) {
      throw new ValidationError('El correo es obligatorio');
    }
    if (normalized.length > 254 || !EMAIL_PATTERN.test(normalized)) {
      throw new ValidationError('El correo no tiene un formato valido', { received: value });
    }

    this.value = normalized;
  }

  equals(other: Email): boolean {
    return other.value === this.value;
  }

  toString(): string {
    return this.value;
  }
}
