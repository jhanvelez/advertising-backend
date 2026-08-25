import { ValidationError } from '@/src/shared/domain/errors';
import { UniqueId } from '@/src/shared/domain/value-objects/UniqueId';

export class ScreenId extends UniqueId {
  constructor(value: string) {
    super(value, 'El id de pantalla');
  }
}

export const SCREEN_ORIENTATIONS = ['PORTRAIT', 'LANDSCAPE'] as const;
export type ScreenOrientationValue = (typeof SCREEN_ORIENTATIONS)[number];

/** Las pantallas del proyecto son verticales; PORTRAIT es el valor por defecto. */
export class ScreenOrientation {
  readonly value: ScreenOrientationValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as ScreenOrientationValue;
    if (!SCREEN_ORIENTATIONS.includes(normalized)) {
      throw new ValidationError(`La orientacion debe ser una de: ${SCREEN_ORIENTATIONS.join(', ')}`, {
        received: value,
      });
    }
    this.value = normalized;
  }

  static portrait(): ScreenOrientation {
    return new ScreenOrientation('PORTRAIT');
  }

  isPortrait(): boolean {
    return this.value === 'PORTRAIT';
  }

  toString(): string {
    return this.value;
  }
}

export const SCREEN_STATUSES = ['ACTIVE', 'MAINTENANCE', 'DISABLED'] as const;
export type ScreenStatusValue = (typeof SCREEN_STATUSES)[number];

export class ScreenStatus {
  readonly value: ScreenStatusValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as ScreenStatusValue;
    if (!SCREEN_STATUSES.includes(normalized)) {
      throw new ValidationError(`El estado debe ser uno de: ${SCREEN_STATUSES.join(', ')}`, {
        received: value,
      });
    }
    this.value = normalized;
  }

  static active(): ScreenStatus {
    return new ScreenStatus('ACTIVE');
  }

  /** Solo una pantalla ACTIVE puede pedir y reproducir su playlist. */
  canPlay(): boolean {
    return this.value === 'ACTIVE';
  }

  toString(): string {
    return this.value;
  }
}

/** Resolucion en pixeles de la pantalla fisica. */
export class Resolution {
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
      throw new ValidationError('La resolucion debe expresarse en pixeles enteros positivos', {
        width,
        height,
      });
    }
    if (width > 20000 || height > 20000) {
      throw new ValidationError('La resolucion supera el maximo admitido (20000px)');
    }

    this.width = width;
    this.height = height;
  }

  static fullHdPortrait(): Resolution {
    return new Resolution(1080, 1920);
  }

  get aspectRatio(): number {
    return this.width / this.height;
  }

  isPortrait(): boolean {
    return this.height > this.width;
  }

  toJSON(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }
}
