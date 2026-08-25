import { buildPage, type Page, type PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { query, withTransaction } from '@/src/shared/infrastructure/persistence/PostgresConnection';

import { Campaign } from '@/src/contexts/advertising/domain/campaign/Campaign';
import {
  CampaignStatus,
  type CampaignId,
  type CampaignStatusValue,
} from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import type {
  AgeGroupValue,
  TargetGenderValue,
} from '@/src/contexts/advertising/domain/campaign/TargetAudience';
import type { MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type {
  AvailabilityQuery,
  CampaignRepository,
  CampaignSearchCriteria,
} from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

interface CampaignRow {
  id: string;
  name: string;
  description: string;
  media_asset_id: string;
  target_gender: TargetGenderValue;
  age_groups: AgeGroupValue[];
  starts_at: Date;
  ends_at: Date;
  status: CampaignStatusValue;
  priority: number;
  display_duration_seconds: number;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
  screen_ids: string[];
}

/** Campos de la campana + sus pantallas asignadas en un solo arreglo. */
const SELECT_CAMPAIGN = `
  SELECT c.id, c.name, c.description, c.media_asset_id, c.target_gender, c.age_groups,
         c.starts_at, c.ends_at, c.status, c.priority, c.display_duration_seconds,
         c.created_by, c.created_at, c.updated_at, c.deleted_at,
         COALESCE(
           ARRAY_AGG(cs.screen_id::text) FILTER (WHERE cs.screen_id IS NOT NULL),
           ARRAY[]::text[]
         ) AS screen_ids
  FROM campaigns c
  LEFT JOIN campaign_screens cs ON cs.campaign_id = c.id
`;

function toDomain(row: CampaignRow): Campaign {
  return Campaign.fromPrimitives({
    id: row.id,
    name: row.name,
    description: row.description,
    mediaAssetId: row.media_asset_id,
    targetGender: row.target_gender,
    ageGroups: row.age_groups,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    priority: row.priority,
    displayDurationSeconds: row.display_duration_seconds,
    screenIds: row.screen_ids ?? [],
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  });
}

export class PostgresCampaignRepository implements CampaignRepository {
  /** Persiste la campana y reemplaza sus pantallas dentro de una transaccion. */
  async save(campaign: Campaign): Promise<void> {
    const data = campaign.toPrimitives();

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO campaigns (
           id, name, description, media_asset_id, target_gender, age_groups,
           starts_at, ends_at, status, priority, display_duration_seconds,
           created_by, created_at, updated_at, deleted_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           media_asset_id = EXCLUDED.media_asset_id,
           target_gender = EXCLUDED.target_gender,
           age_groups = EXCLUDED.age_groups,
           starts_at = EXCLUDED.starts_at,
           ends_at = EXCLUDED.ends_at,
           status = EXCLUDED.status,
           priority = EXCLUDED.priority,
           display_duration_seconds = EXCLUDED.display_duration_seconds,
           updated_at = EXCLUDED.updated_at,
           deleted_at = EXCLUDED.deleted_at`,
        [
          data.id,
          data.name,
          data.description,
          data.mediaAssetId,
          data.targetGender,
          data.ageGroups,
          data.startsAt,
          data.endsAt,
          data.status,
          data.priority,
          data.displayDurationSeconds,
          data.createdBy,
          data.createdAt,
          data.updatedAt,
          data.deletedAt,
        ],
      );

      await client.query(
        `DELETE FROM campaign_screens
         WHERE campaign_id = $1 AND NOT (screen_id = ANY($2::uuid[]))`,
        [data.id, data.screenIds],
      );

      if (data.screenIds.length > 0) {
        await client.query(
          `INSERT INTO campaign_screens (campaign_id, screen_id)
           SELECT $1, UNNEST($2::uuid[])
           ON CONFLICT DO NOTHING`,
          [data.id, data.screenIds],
        );
      }
    });
  }

  async findById(id: CampaignId, options?: { includeDeleted?: boolean }): Promise<Campaign | null> {
    const result = await query<CampaignRow>(
      `${SELECT_CAMPAIGN}
       WHERE c.id = $1 ${options?.includeDeleted ? '' : 'AND c.deleted_at IS NULL'}
       GROUP BY c.id
       LIMIT 1`,
      [id.value],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async countUsingMedia(mediaAssetId: MediaAssetId): Promise<number> {
    const result = await query<{ count: string }>(
      // Incluye las eliminadas: la llave foranea es RESTRICT y una campana con
      // borrado logico todavia referencia el archivo.
      `SELECT COUNT(*) AS count FROM campaigns WHERE media_asset_id = $1`,
      [mediaAssetId.value],
    );

    return Number(result.rows[0]?.count ?? 0);
  }

  async lastChangeForScreen(screenId: ScreenId): Promise<Date | null> {
    const result = await query<{ last_change: Date | null }>(
      `SELECT MAX(c.updated_at) AS last_change
       FROM campaigns c
       JOIN campaign_screens cs ON cs.campaign_id = c.id
       WHERE cs.screen_id = $1 AND c.deleted_at IS NULL`,
      [screenId.value],
    );

    return result.rows[0]?.last_change ?? null;
  }

  async search(criteria: CampaignSearchCriteria, page: PageRequest): Promise<Page<Campaign>> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!criteria.includeDeleted) conditions.push('c.deleted_at IS NULL');

    if (criteria.search) {
      params.push(`%${criteria.search.trim()}%`);
      conditions.push(`(c.name ILIKE $${params.length} OR c.description ILIKE $${params.length})`);
    }
    if (criteria.statuses?.length) {
      params.push(criteria.statuses);
      conditions.push(`c.status = ANY($${params.length}::text[])`);
    }
    if (criteria.screenId) {
      params.push(criteria.screenId);
      conditions.push(
        `EXISTS (SELECT 1 FROM campaign_screens f WHERE f.campaign_id = c.id AND f.screen_id = $${params.length})`,
      );
    }
    if (criteria.venueId) {
      params.push(criteria.venueId);
      conditions.push(
        `EXISTS (
           SELECT 1 FROM campaign_screens f
           JOIN screens s ON s.id = f.screen_id
           WHERE f.campaign_id = c.id AND s.venue_id = $${params.length}
         )`,
      );
    }
    if (criteria.gender) {
      params.push(criteria.gender);
      conditions.push(`c.target_gender = $${params.length}`);
    }
    if (criteria.ageGroup) {
      params.push(criteria.ageGroup);
      conditions.push(`$${params.length} = ANY(c.age_groups)`);
    }
    if (criteria.availableAt) {
      params.push(criteria.availableAt);
      conditions.push(
        `c.status = ANY($${params.length + 1}::text[]) AND c.starts_at <= $${params.length} AND c.ends_at >= $${params.length}`,
      );
      params.push(CampaignStatus.broadcastable());
    }
    if (criteria.startsAfter) {
      params.push(criteria.startsAfter);
      conditions.push(`c.starts_at >= $${params.length}`);
    }
    if (criteria.endsBefore) {
      params.push(criteria.endsBefore);
      conditions.push(`c.ends_at <= $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(page.limit, page.offset);

    const result = await query<CampaignRow & { total_count: string }>(
      `${SELECT_CAMPAIGN}
       ${where}
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const countResult = await query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM campaigns c ${where}`,
      params.slice(0, params.length - 2),
    );

    return buildPage(
      result.rows.map(toDomain),
      Number(countResult.rows[0]?.count ?? 0),
      page,
    );
  }

  /**
   * Campanas emitibles en un instante: estado que permite emision, vigencia
   * vigente y, si se indica, asignadas a una pantalla y compatibles con la
   * audiencia detectada.
   */
  async findAvailable(availability: AvailabilityQuery): Promise<Campaign[]> {
    const params: unknown[] = [availability.at, CampaignStatus.broadcastable()];
    const conditions = [
      'c.deleted_at IS NULL',
      'c.status = ANY($2::text[])',
      'c.starts_at <= $1',
      'c.ends_at >= $1',
    ];

    if (availability.screenId) {
      params.push(availability.screenId.value);
      conditions.push(
        `EXISTS (SELECT 1 FROM campaign_screens f WHERE f.campaign_id = c.id AND f.screen_id = $${params.length})`,
      );
    }
    if (availability.gender) {
      params.push(availability.gender);
      conditions.push(`(c.target_gender = 'ALL' OR c.target_gender = $${params.length})`);
    }
    if (availability.ageGroup) {
      params.push(availability.ageGroup);
      conditions.push(`$${params.length} = ANY(c.age_groups)`);
    }

    const result = await query<CampaignRow>(
      `${SELECT_CAMPAIGN}
       WHERE ${conditions.join(' AND ')}
       GROUP BY c.id
       ORDER BY c.priority DESC, c.starts_at ASC, c.created_at ASC`,
      params,
    );

    return result.rows.map(toDomain);
  }
}
