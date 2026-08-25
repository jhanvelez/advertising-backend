import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import type { VenueId } from '../venue/Venue';
import type { Screen } from '../screen/Screen';
import type { ScreenId, ScreenStatusValue } from '../screen/ScreenValueObjects';

export interface ScreenSearchCriteria {
  search?: string;
  venueId?: string;
  status?: ScreenStatusValue;
  includeDeleted?: boolean;
}

export interface ScreenRepository {
  save(screen: Screen): Promise<void>;
  findById(id: ScreenId): Promise<Screen | null>;
  findByApiKeyHash(apiKeyHash: string): Promise<Screen | null>;
  findManyByIds(ids: readonly ScreenId[]): Promise<Screen[]>;
  search(criteria: ScreenSearchCriteria, page: PageRequest): Promise<Page<Screen>>;
  listByVenue(venueId: VenueId): Promise<Screen[]>;
  touchLastSeen(id: ScreenId, at: Date): Promise<void>;
}
