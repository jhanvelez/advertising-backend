import type { NextRequest } from 'next/server';

import { ValidationError } from '@/src/shared/domain/errors';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { created, noContent } from '@/src/shared/infrastructure/http/ApiResponse';
import { requireRole, requireScreenOrUser } from '@/src/shared/infrastructure/http/guards';

import { UploadMedia } from '@/src/contexts/advertising/application/media/UploadMedia';

/** Interpreta el encabezado Range (solo el primer rango, `bytes=inicio-fin`). */
function parseRange(header: string | null): { start: number; end?: number } | undefined {
  if (!header) return undefined;

  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return undefined;

  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return undefined;

  // `bytes=-500` significa los ultimos 500 bytes: se resuelve como offset 0
  // porque el tamano real solo lo conoce el almacenamiento.
  if (!rawStart) return { start: 0 };

  return { start: Number(rawStart), end: rawEnd ? Number(rawEnd) : undefined };
}

function toOptionalNumber(value: FormDataEntryValue | null): number | null {
  if (value === null || value === '') return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export const MediaController = {
  /**
   * POST /api/v1/media
   *
   * Acepta dos formas de envio:
   *  - multipart/form-data con el campo `file` (comodo desde el panel).
   *  - cuerpo binario crudo con `Content-Type` del archivo y `X-File-Name`
   *    (recomendado para videos grandes: se escribe en disco en streaming).
   */
  async upload(request: NextRequest) {
    const user = await requireRole(request, 'MANAGER');
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.toLowerCase().startsWith('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file');
      UploadMedia.assertHasFile(file);

      const asset = await getContainer().advertising.uploadMedia.execute({
        content: file.stream(),
        originalName: file.name,
        mimeType: file.type,
        durationSeconds: toOptionalNumber(form.get('durationSeconds')),
        width: toOptionalNumber(form.get('width')),
        height: toOptionalNumber(form.get('height')),
        uploadedBy: user.id.value,
      });

      return created(asset);
    }

    if (!request.body) {
      throw new ValidationError('El cuerpo de la peticion esta vacio', undefined, 'MISSING_FILE');
    }

    const asset = await getContainer().advertising.uploadMedia.execute({
      content: request.body,
      originalName: request.headers.get('x-file-name') ?? 'archivo',
      mimeType: contentType,
      durationSeconds: toOptionalNumber(request.headers.get('x-duration-seconds')),
      width: toOptionalNumber(request.headers.get('x-width')),
      height: toOptionalNumber(request.headers.get('x-height')),
      uploadedBy: user.id.value,
    });

    return created(asset);
  },

  /**
   * GET /api/v1/media/:id/content
   *
   * Devuelve el binario para descarga o reproduccion. Acepta el token de
   * usuario o la llave de la pantalla, soporta Range y responde 304 cuando el
   * reproductor ya tiene el archivo (ETag = checksum SHA-256).
   */
  async download(request: NextRequest, id: string) {
    await requireScreenOrUser(request);

    const range = parseRange(request.headers.get('range'));
    const { asset, content } = await getContainer().advertising.streamMedia.execute({ id, range });

    const etag = `"${asset.checksumSha256}"`;
    if (request.headers.get('if-none-match') === etag) {
      await content.stream.cancel().catch(() => undefined);
      return new Response(null, { status: 304, headers: { ETag: etag } });
    }

    const headers = new Headers({
      'Content-Type': asset.mimeType,
      'Content-Length': String(content.contentLength),
      'Accept-Ranges': 'bytes',
      ETag: etag,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Checksum-Sha256': asset.checksumSha256,
    });

    if (request.nextUrl.searchParams.get('download') === 'true') {
      headers.set('Content-Disposition', `attachment; filename="${encodeURIComponent(asset.originalName)}"`);
    }

    if (content.range) {
      headers.set('Content-Range', `bytes ${content.range.start}-${content.range.end}/${content.totalBytes}`);
      return new Response(content.stream, { status: 206, headers });
    }

    return new Response(content.stream, { status: 200, headers });
  },

  /** DELETE /api/v1/media/:id */
  async remove(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    await getContainer().advertising.deleteMedia.execute(id);

    return noContent();
  },
};
