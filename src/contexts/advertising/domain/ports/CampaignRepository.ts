import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';
import type { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

import type { Campaign } from '../campaign/Campaign';
import type { CampaignId, CampaignStatusValue } from '../campaign/CampaignStatus';
import type { AgeGroupValue, TargetGenderValue } from '../campaign/TargetAudience';
import type { MediaAssetId } from '../media/MediaAsset';

export interface CampaignSearchCriteria {
  search?: string;
  statuses?: CampaignStatusValue[];
  screenId?: string;
  venueId?: string;
  gender?: TargetGenderValue;
  ageGroup?: AgeGroupValue;
  /** Solo campanas cuya vigencia y estado las hacen emitibles en ese instante. */
  availableAt?: Date;
  startsAfter?: Date;
  endsBefore?: Date;
  includeDeleted?: boolean;
}

export interface AvailabilityQuery {
  at: Date;
  screenId?: ScreenId;
  gender?: TargetGenderValue;
  ageGroup?: AgeGroupValue;
}

/** Puerto de persistencia del agregado Campaign (incluye sus pantallas). */
export interface CampaignRepository {
  save(campaign: Campaign): Promise<void>;
  findById(id: CampaignId, options?: { includeDeleted?: boolean }): Promise<Campaign | null>;
  search(criteria: CampaignSearchCriteria, page: PageRequest): Promise<Page<Campaign>>;
  /** Campanas disponibles ordenadas por prioridad; alimenta la playlist. */
  findAvailable(query: AvailabilityQuery): Promise<Campaign[]>;
  /** Marca de tiempo mas reciente entre las campanas de una pantalla (para el ETag). */
  lastChangeForScreen(screenId: ScreenId): Promise<Date | null>;
  countUsingMedia(mediaAssetId: MediaAssetId): Promise<number>;
}
