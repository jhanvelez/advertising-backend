import { ValidationError } from '@/src/shared/domain/errors';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Identificador UUID. Cada agregado extiende esta clase para tener su propio
 * tipo y evitar que un ScreenId se cuele donde se espera un CampaignId.
 */
export abstract class UniqueId {
  readonly value: string;

  protected constructor(value: string, label: string) {
    const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (!UUID_PATTERN.test(normalized)) {
      throw new ValidationError(`${label} debe ser un UUID valido`, { received: value });
    }
    this.value = normalized;
  }

  equals(other: UniqueId | null | undefined): boolean {
    return other instanceof UniqueId && other.value === this.value;
  }

  toString(): string {
    return this.value;
  }

  toJSON(): string {
    return this.value;
  }
}
