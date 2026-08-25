import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

import { MediaAsset, MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { MediaTypeValue } from '@/src/contexts/advertising/domain/media/MediaType';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';

interface MediaAssetRow {
  id: string;
  type: MediaTypeValue;
  mime_type: string;
  original_name: string;
  storage_key: string;
  size_bytes: string;
  checksum_sha256: string;
  duration_seconds: number | null;
  width_px: number | null;
  height_px: number | null;
  uploaded_by: string | null;
  created_at: Date;
}

const COLUMNS =
  'id, type, mime_type, original_name, storage_key, size_bytes, checksum_sha256, duration_seconds, width_px, height_px, uploaded_by, created_at';

function toDomain(row: MediaAssetRow): MediaAsset {
  return MediaAsset.fromPrimitives({
    id: row.id,
    type: row.type,
    mimeType: row.mime_type,
    originalName: row.original_name,
    storageKey: row.storage_key,
    sizeBytes: Number(row.size_bytes),
    checksumSha256: row.checksum_sha256,
    durationSeconds: row.duration_seconds,
    widthPx: row.width_px,
    heightPx: row.height_px,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
  });
}

export class PostgresMediaAssetRepository implements MediaAssetRepository {
  async save(asset: MediaAsset): Promise<void> {
    const data = asset.toPrimitives();

    await query(
      `INSERT INTO media_assets (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO NOTHING`,
      [
        data.id,
        data.type,
        data.mimeType,
        data.originalName,
        data.storageKey,
        data.sizeBytes,
        data.checksumSha256,
        data.durationSeconds,
        data.widthPx,
        data.heightPx,
        data.uploadedBy,
        data.createdAt,
      ],
    );
  }

  async findById(id: MediaAssetId): Promise<MediaAsset | null> {
    const result = await query<MediaAssetRow>(
      `SELECT ${COLUMNS} FROM media_assets WHERE id = $1 LIMIT 1`,
      [id.value],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async findManyByIds(ids: readonly MediaAssetId[]): Promise<MediaAsset[]> {
    if (ids.length === 0) return [];

    const unique = [...new Set(ids.map((id) => id.value))];
    const result = await query<MediaAssetRow>(
      `SELECT ${COLUMNS} FROM media_assets WHERE id = ANY($1::uuid[])`,
      [unique],
    );

    return result.rows.map(toDomain);
  }

  async delete(id: MediaAssetId): Promise<void> {
    await query(`DELETE FROM media_assets WHERE id = $1`, [id.value]);
  }
}
