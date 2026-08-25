import { ValidationError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';

import { toMediaAssetDto, type MediaAssetDto } from '@/src/contexts/advertising/application/dto/MediaAssetDto';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { MediaStorage } from '@/src/contexts/advertising/domain/ports/MediaStorage';
import { MediaAsset, MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import { MediaType } from '@/src/contexts/advertising/domain/media/MediaType';

export interface UploadMediaInput {
  content: ReadableStream<Uint8Array>;
  originalName: string;
  mimeType: string;
  /** Duracion real del video; el cliente la calcula al seleccionar el archivo. */
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  uploadedBy?: string | null;
}

/**
 * Sube una imagen o un video y lo registra como recurso reutilizable.
 *
 * El archivo se guarda primero en el almacenamiento y luego se persiste el
 * metadato; si el registro falla se borra el binario para no dejar huerfanos.
 */
export class UploadMedia {
  constructor(
    private readonly storage: MediaStorage,
    private readonly assets: MediaAssetRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly maxBytes: number,
    private readonly baseUrl: string,
  ) {}

  async execute(input: UploadMediaInput): Promise<MediaAssetDto> {
    if (!MediaType.isSupported(input.mimeType)) {
      // Se valida antes de escribir en disco para no consumir el stream en vano.
      MediaType.fromMimeType(input.mimeType);
    }

    const stored = await this.storage.store({
      content: input.content,
      originalName: input.originalName,
      mimeType: input.mimeType,
      maxBytes: this.maxBytes,
    });

    try {
      const asset = MediaAsset.create({
        id: new MediaAssetId(this.ids.generate()),
        mimeType: input.mimeType,
        originalName: input.originalName,
        storageKey: stored.storageKey,
        sizeBytes: stored.sizeBytes,
        checksumSha256: stored.checksumSha256,
        durationSeconds: input.durationSeconds ?? null,
        widthPx: input.width ?? null,
        heightPx: input.height ?? null,
        uploadedBy: input.uploadedBy ?? null,
        now: this.clock.now(),
      });

      await this.assets.save(asset);

      return toMediaAssetDto(asset, this.baseUrl);
    } catch (error) {
      await this.storage.remove(stored.storageKey).catch(() => undefined);
      throw error;
    }
  }

  static assertHasFile(file: unknown): asserts file is File {
    if (!(file instanceof File) || file.size === 0) {
      throw new ValidationError('Debe adjuntar un archivo en el campo "file"', undefined, 'MISSING_FILE');
    }
  }
}
