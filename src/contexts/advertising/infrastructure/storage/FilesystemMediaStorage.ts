import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import { NotFoundError, PayloadTooLargeError, ValidationError } from '@/src/shared/domain/errors';

import { MediaType } from '@/src/contexts/advertising/domain/media/MediaType';
import type {
  MediaContent,
  MediaStorage,
  StoreMediaInput,
  StoredMediaFile,
} from '@/src/contexts/advertising/domain/ports/MediaStorage';

/**
 * Adaptador de almacenamiento en disco.
 *
 * Los archivos se guardan bajo `STORAGE_DIR/aaaa/mm/uuid.ext`, que en Docker es
 * el volumen `./storage`. Sustituirlo por S3 solo implica escribir otro
 * adaptador de MediaStorage.
 */
export class FilesystemMediaStorage implements MediaStorage {
  constructor(private readonly rootDir: string) {}

  async store(input: StoreMediaInput): Promise<StoredMediaFile> {
    const now = new Date();
    const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const storageKey = `${folder}/${randomUUID()}.${MediaType.extensionFor(input.mimeType)}`;
    const absolutePath = this.resolve(storageKey);

    await mkdir(path.dirname(absolutePath), { recursive: true });

    const hash = createHash('sha256');
    let sizeBytes = 0;

    const counted = new ReadableStream<Uint8Array>({
      start: async (controller) => {
        const reader = input.content.getReader();

        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!value) continue;

            sizeBytes += value.byteLength;
            if (sizeBytes > input.maxBytes) {
              throw new PayloadTooLargeError(
                `El archivo supera el maximo permitido de ${Math.floor(input.maxBytes / (1024 * 1024))} MB`,
                'MEDIA_TOO_LARGE',
                { maxBytes: input.maxBytes },
              );
            }

            hash.update(value);
            controller.enqueue(value);
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        } finally {
          reader.releaseLock();
        }
      },
    });

    try {
      await pipeline(Readable.fromWeb(counted as never), createWriteStream(absolutePath));
    } catch (error) {
      await rm(absolutePath, { force: true });
      throw error;
    }

    if (sizeBytes === 0) {
      await rm(absolutePath, { force: true });
      throw new ValidationError('El archivo esta vacio', undefined, 'EMPTY_FILE');
    }

    return { storageKey, sizeBytes, checksumSha256: hash.digest('hex') };
  }

  async read(storageKey: string, range?: { start: number; end?: number }): Promise<MediaContent> {
    const absolutePath = this.resolve(storageKey);

    let totalBytes: number;
    try {
      totalBytes = (await stat(absolutePath)).size;
    } catch {
      throw new NotFoundError('Archivo', storageKey);
    }

    if (!range) {
      return {
        stream: Readable.toWeb(createReadStream(absolutePath)) as ReadableStream<Uint8Array>,
        totalBytes,
        contentLength: totalBytes,
        range: null,
      };
    }

    const start = Math.max(0, Math.floor(range.start));
    const end = Math.min(totalBytes - 1, range.end === undefined ? totalBytes - 1 : Math.floor(range.end));

    if (start >= totalBytes || end < start) {
      throw new ValidationError('El rango solicitado esta fuera del archivo', { totalBytes }, 'RANGE_NOT_SATISFIABLE');
    }

    return {
      stream: Readable.toWeb(createReadStream(absolutePath, { start, end })) as ReadableStream<Uint8Array>,
      totalBytes,
      contentLength: end - start + 1,
      range: { start, end },
    };
  }

  async remove(storageKey: string): Promise<void> {
    await rm(this.resolve(storageKey), { force: true });
  }

  /** Impide que una clave manipulada escape del directorio de almacenamiento. */
  private resolve(storageKey: string): string {
    const root = path.resolve(this.rootDir);
    const absolutePath = path.resolve(root, storageKey);

    if (absolutePath !== root && !absolutePath.startsWith(root + path.sep)) {
      throw new ValidationError('Ruta de archivo invalida', undefined, 'INVALID_STORAGE_KEY');
    }

    return absolutePath;
  }
}
