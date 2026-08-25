import { buildPage, type Page, type PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

import type {
  ScreenRepository,
  ScreenSearchCriteria,
} from '@/src/contexts/devices/domain/ports/ScreenRepository';
import { Screen } from '@/src/contexts/devices/domain/screen/Screen';
import type {
  ScreenId,
  ScreenOrientationValue,
  ScreenStatusValue,
} from '@/src/contexts/devices/domain/screen/ScreenValueObjects';
import type { VenueId } from '@/src/contexts/devices/domain/venue/Venue';

interface ScreenRow {
  id: string;
  venue_id: string;
  name: string;
  orientation: ScreenOrientationValue;
  width_px: number;
  height_px: number;
  status: ScreenStatusValue;
  api_key_hash: string;
  last_seen_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

const COLUMNS =
  'id, venue_id, name, orientation, width_px, height_px, status, api_key_hash, last_seen_at, created_at, updated_at, deleted_at';

function toDomain(row: ScreenRow): Screen {
  return Screen.fromPrimitives({
    id: row.id,
    venueId: row.venue_id,
    name: row.name,
    orientation: row.orientation,
    widthPx: row.width_px,
    heightPx: row.height_px,
    status: row.status,
    apiKeyHash: row.api_key_hash,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  });
}

export class PostgresScreenRepository implements ScreenRepository {
  async save(screen: Screen): Promise<void> {
    const data = screen.toPrimitives();

    await query(
      `INSERT INTO screens (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (id) DO UPDATE SET
         venue_id = EXCLUDED.venue_id,
         name = EXCLUDED.name,
         orientation = EXCLUDED.orientation,
         width_px = EXCLUDED.width_px,
         height_px = EXCLUDED.height_px,
         status = EXCLUDED.status,
         api_key_hash = EXCLUDED.api_key_hash,
         last_seen_at = EXCLUDED.last_seen_at,
         updated_at = EXCLUDED.updated_at,
         deleted_at = EXCLUDED.deleted_at`,
      [
        data.id,
        data.venueId,
        data.name,
        data.orientation,
        data.widthPx,
        data.heightPx,
        data.status,
        data.apiKeyHash,
        data.lastSeenAt,
        data.createdAt,
        data.updatedAt,
        data.deletedAt,
      ],
    );
  }

  async findById(id: ScreenId): Promise<Screen | null> {
    const result = await query<ScreenRow>(
      `SELECT ${COLUMNS} FROM screens WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [id.value],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async findByApiKeyHash(apiKeyHash: string): Promise<Screen | null> {
    const result = await query<ScreenRow>(
      `SELECT ${COLUMNS} FROM screens WHERE api_key_hash = $1 AND deleted_at IS NULL LIMIT 1`,
      [apiKeyHash],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async findManyByIds(ids: readonly ScreenId[]): Promise<Screen[]> {
    if (ids.length === 0) return [];

    const result = await query<ScreenRow>(
      `SELECT ${COLUMNS} FROM screens WHERE id = ANY($1::uuid[]) AND deleted_at IS NULL`,
      [ids.map((id) => id.value)],
    );

    return result.rows.map(toDomain);
  }

  async search(criteria: ScreenSearchCriteria, page: PageRequest): Promise<Page<Screen>> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!criteria.includeDeleted) conditions.push('deleted_at IS NULL');

    if (criteria.search) {
      params.push(`%${criteria.search.trim()}%`);
      conditions.push(`name ILIKE $${params.length}`);
    }
    if (criteria.venueId) {
      params.push(criteria.venueId);
      conditions.push(`venue_id = $${params.length}`);
    }
    if (criteria.status) {
      params.push(criteria.status);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(page.limit, page.offset);

    const result = await query<ScreenRow & { total_count: string }>(
      `SELECT ${COLUMNS}, COUNT(*) OVER() AS total_count
       FROM screens
       ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const total = result.rows[0] ? Number(result.rows[0].total_count) : 0;

    return buildPage(result.rows.map(toDomain), total, page);
  }

  async listByVenue(venueId: VenueId): Promise<Screen[]> {
    const result = await query<ScreenRow>(
      `SELECT ${COLUMNS} FROM screens
       WHERE venue_id = $1 AND deleted_at IS NULL
       ORDER BY name ASC`,
      [venueId.value],
    );

    return result.rows.map(toDomain);
  }

  async touchLastSeen(id: ScreenId, at: Date): Promise<void> {
    await query(`UPDATE screens SET last_seen_at = $2 WHERE id = $1`, [id.value, at]);
  }
}
