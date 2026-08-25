import type { MediaAsset } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { MediaTypeValue } from '@/src/contexts/advertising/domain/media/MediaType';

export interface MediaAssetDto {
  id: string;
  type: MediaTypeValue;
  mimeType: string;
  originalName: string;
  sizeBytes: number;
  checksumSha256: string;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  /** Ruta relativa para descargar/streamear el archivo. */
  path: string;
  /** URL absoluta lista para el reproductor Electron. */
  downloadUrl: string;
  createdAt: string;
}

export function mediaPath(id: string): string {
  return `/api/v1/media/${id}/content`;
}

export function toMediaAssetDto(asset: MediaAsset, baseUrl: string): MediaAssetDto {
  const data = asset.toPrimitives();
  const path = mediaPath(data.id);

  return {
    id: data.id,
    type: data.type,
    mimeType: data.mimeType,
    originalName: data.originalName,
    sizeBytes: data.sizeBytes,
    checksumSha256: data.checksumSha256,
    durationSeconds: data.durationSeconds,
    width: data.widthPx,
    height: data.heightPx,
    path,
    downloadUrl: `${baseUrl.replace(/\/+$/, '')}${path}`,
    createdAt: data.createdAt.toISOString(),
  };
}
