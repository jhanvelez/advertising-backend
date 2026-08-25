import { ValidationError } from '@/src/shared/domain/errors';
import { UniqueId } from '@/src/shared/domain/value-objects/UniqueId';

import { MediaType, type MediaTypeValue } from './MediaType';

export class MediaAssetId extends UniqueId {
  constructor(value: string) {
    super(value, 'El id de archivo');
  }
}

export interface MediaAssetPrimitives {
  id: string;
  type: MediaTypeValue;
  mimeType: string;
  originalName: string;
  storageKey: string;
  sizeBytes: number;
  checksumSha256: string;
  durationSeconds: number | null;
  widthPx: number | null;
  heightPx: number | null;
  uploadedBy: string | null;
  createdAt: Date;
}

/**
 * Archivo subido (imagen o video) que una campana muestra en pantalla.
 *
 * Es inmutable: para cambiar el contenido se sube un archivo nuevo y se
 * reapunta la campana. Asi el reproductor puede cachear por checksum sin
 * riesgo de servir contenido viejo.
 */
export class MediaAsset {
  private constructor(
    readonly id: MediaAssetId,
    readonly type: MediaType,
    readonly mimeType: string,
    readonly originalName: string,
    readonly storageKey: string,
    readonly sizeBytes: number,
    readonly checksumSha256: string,
    readonly durationSeconds: number | null,
    readonly widthPx: number | null,
    readonly heightPx: number | null,
    readonly uploadedBy: string | null,
    readonly createdAt: Date,
  ) {}

  static create(params: {
    id: MediaAssetId;
    mimeType: string;
    originalName: string;
    storageKey: string;
    sizeBytes: number;
    checksumSha256: string;
    durationSeconds?: number | null;
    widthPx?: number | null;
    heightPx?: number | null;
    uploadedBy?: string | null;
    now: Date;
  }): MediaAsset {
    const type = MediaType.fromMimeType(params.mimeType);

    if (!Number.isInteger(params.sizeBytes) || params.sizeBytes <= 0) {
      throw new ValidationError('El archivo esta vacio o su tamano es invalido');
    }
    if (params.durationSeconds != null && (!Number.isFinite(params.durationSeconds) || params.durationSeconds <= 0)) {
      throw new ValidationError('La duracion del video debe ser mayor a cero');
    }

    return new MediaAsset(
      params.id,
      type,
      params.mimeType.split(';')[0].trim().toLowerCase(),
      (params.originalName || 'archivo').trim().slice(0, 255),
      params.storageKey,
      params.sizeBytes,
      params.checksumSha256,
      params.durationSeconds != null ? Math.round(params.durationSeconds) : null,
      params.widthPx ?? null,
      params.heightPx ?? null,
      params.uploadedBy ?? null,
      params.now,
    );
  }

  static fromPrimitives(primitives: MediaAssetPrimitives): MediaAsset {
    return new MediaAsset(
      new MediaAssetId(primitives.id),
      new MediaType(primitives.type),
      primitives.mimeType,
      primitives.originalName,
      primitives.storageKey,
      Number(primitives.sizeBytes),
      primitives.checksumSha256,
      primitives.durationSeconds,
      primitives.widthPx,
      primitives.heightPx,
      primitives.uploadedBy,
      primitives.createdAt,
    );
  }

  /**
   * Segundos que debe permanecer en pantalla: un video dura lo que dura el
   * archivo; una imagen usa la duracion configurada en la campana.
   */
  playbackSecondsOr(fallbackSeconds: number): number {
    if (this.type.isVideo() && this.durationSeconds) return this.durationSeconds;
    return fallbackSeconds;
  }

  toPrimitives(): MediaAssetPrimitives {
    return {
      id: this.id.value,
      type: this.type.value,
      mimeType: this.mimeType,
      originalName: this.originalName,
      storageKey: this.storageKey,
      sizeBytes: this.sizeBytes,
      checksumSha256: this.checksumSha256,
      durationSeconds: this.durationSeconds,
      widthPx: this.widthPx,
      heightPx: this.heightPx,
      uploadedBy: this.uploadedBy,
      createdAt: this.createdAt,
    };
  }
}
