import { buildPage, type Page, type PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

import type {
  VenueRepository,
  VenueSearchCriteria,
} from '@/src/contexts/devices/domain/ports/VenueRepository';
import { Venue, type VenueId } from '@/src/contexts/devices/domain/venue/Venue';

interface VenueRow {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

const COLUMNS = 'id, name, address, city, created_at, updated_at, deleted_at';

function toDomain(row: VenueRow): Venue {
  return Venue.fromPrimitives({
    id: row.id,
    name: row.name,
    address: row.address,
    city: row.city,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  });
}

export class PostgresVenueRepository implements VenueRepository {
  async save(venue: Venue): Promise<void> {
    const data = venue.toPrimitives();

    await query(
      `INSERT INTO venues (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         address = EXCLUDED.address,
         city = EXCLUDED.city,
         updated_at = EXCLUDED.updated_at,
         deleted_at = EXCLUDED.deleted_at`,
      [data.id, data.name, data.address, data.city, data.createdAt, data.updatedAt, data.deletedAt],
    );
  }

  async findById(id: VenueId): Promise<Venue | null> {
    const result = await query<VenueRow>(
      `SELECT ${COLUMNS} FROM venues WHERE id = $1 AND deleted_at IS NULL LIMIT 1`,
      [id.value],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async findByName(name: string): Promise<Venue | null> {
    const result = await query<VenueRow>(
      `SELECT ${COLUMNS} FROM venues
       WHERE lower(name) = lower($1) AND deleted_at IS NULL
       LIMIT 1`,
      [name.trim()],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async search(criteria: VenueSearchCriteria, page: PageRequest): Promise<Page<Venue>> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!criteria.includeDeleted) conditions.push('deleted_at IS NULL');

    if (criteria.search) {
      params.push(`%${criteria.search.trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR city ILIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(page.limit, page.offset);

    const result = await query<VenueRow & { total_count: string }>(
      `SELECT ${COLUMNS}, COUNT(*) OVER() AS total_count
       FROM venues
       ${where}
       ORDER BY name ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const total = result.rows[0] ? Number(result.rows[0].total_count) : 0;

    return buildPage(result.rows.map(toDomain), total, page);
  }

  async countScreens(id: VenueId): Promise<number> {
    const result = await query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM screens WHERE venue_id = $1 AND deleted_at IS NULL`,
      [id.value],
    );

    return Number(result.rows[0]?.count ?? 0);
  }
}
