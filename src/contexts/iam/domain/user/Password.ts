import { ValidationError } from '@/src/shared/domain/errors';

/**
 * Contrasena en claro. Solo vive el tiempo necesario para hashearla o
 * compararla; nunca se persiste ni se serializa.
 */
export class PlainPassword {
  readonly value: string;

  constructor(value: string) {
    const raw = typeof value === 'string' ? value : '';

    if (raw.length < 8) {
      throw new ValidationError('La contrasena debe tener al menos 8 caracteres');
    }
    if (raw.length > 128) {
      throw new ValidationError('La contrasena no puede superar 128 caracteres');
    }
    if (!/[a-zA-Z]/.test(raw) || !/[0-9]/.test(raw)) {
      throw new ValidationError('La contrasena debe combinar al menos una letra y un numero');
    }

    this.value = raw;
  }

  toString(): string {
    return '[contrasena oculta]';
  }

  toJSON(): string {
    return '[contrasena oculta]';
  }
}

/** Hash resultante de aplicar el PasswordHasher; es lo unico que se persiste. */
export class HashedPassword {
  readonly value: string;

  constructor(value: string) {
    if (typeof value !== 'string' || value.trim().length < 20) {
      throw new ValidationError('El hash de la contrasena es invalido');
    }
    this.value = value;
  }

  toString(): string {
    return '[hash oculto]';
  }

  toJSON(): string {
    return '[hash oculto]';
  }
}
