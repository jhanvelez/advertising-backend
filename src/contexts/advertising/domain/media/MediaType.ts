import { ValidationError } from '@/src/shared/domain/errors';

export const MEDIA_TYPES = ['IMAGE', 'VIDEO'] as const;
export type MediaTypeValue = (typeof MEDIA_TYPES)[number];

/**
 * Formatos aceptados. La publicidad puede ser imagen o video: el reproductor
 * Electron descarga el archivo y lo muestra a pantalla completa.
 */
const MIME_CATALOG: Record<string, { type: MediaTypeValue; extension: string }> = {
  'image/jpeg': { type: 'IMAGE', extension: 'jpg' },
  'image/png': { type: 'IMAGE', extension: 'png' },
  'image/webp': { type: 'IMAGE', extension: 'webp' },
  'image/gif': { type: 'IMAGE', extension: 'gif' },
  'image/avif': { type: 'IMAGE', extension: 'avif' },
  'video/mp4': { type: 'VIDEO', extension: 'mp4' },
  'video/webm': { type: 'VIDEO', extension: 'webm' },
  'video/quicktime': { type: 'VIDEO', extension: 'mov' },
  'video/x-matroska': { type: 'VIDEO', extension: 'mkv' },
};

export const SUPPORTED_MIME_TYPES = Object.keys(MIME_CATALOG);

export class MediaType {
  readonly value: MediaTypeValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as MediaTypeValue;
    if (!MEDIA_TYPES.includes(normalized)) {
      throw new ValidationError(`El tipo de medio debe ser uno de: ${MEDIA_TYPES.join(', ')}`, {
        received: value,
      });
    }
    this.value = normalized;
  }

  /** Deriva el tipo a partir del mime type declarado por el cliente. */
  static fromMimeType(mimeType: string): MediaType {
    const entry = MIME_CATALOG[MediaType.normalizeMime(mimeType)];
    if (!entry) {
      throw new ValidationError(
        `Formato no soportado. Use uno de: ${SUPPORTED_MIME_TYPES.join(', ')}`,
        { received: mimeType },
        'UNSUPPORTED_MEDIA_TYPE',
      );
    }

    return new MediaType(entry.type);
  }

  static extensionFor(mimeType: string): string {
    return MIME_CATALOG[MediaType.normalizeMime(mimeType)]?.extension ?? 'bin';
  }

  static isSupported(mimeType: string): boolean {
    return MediaType.normalizeMime(mimeType) in MIME_CATALOG;
  }

  private static normalizeMime(mimeType: string): string {
    return String(mimeType ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase();
  }

  isVideo(): boolean {
    return this.value === 'VIDEO';
  }

  isImage(): boolean {
    return this.value === 'IMAGE';
  }

  toString(): string {
    return this.value;
  }
}
