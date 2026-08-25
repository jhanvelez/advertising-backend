import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import type { Venue, VenueId } from '../venue/Venue';

export interface VenueSearchCriteria {
  search?: string;
  includeDeleted?: boolean;
}

export interface VenueRepository {
  save(venue: Venue): Promise<void>;
  findById(id: VenueId): Promise<Venue | null>;
  findByName(name: string): Promise<Venue | null>;
  search(criteria: VenueSearchCriteria, page: PageRequest): Promise<Page<Venue>>;
  countScreens(id: VenueId): Promise<number>;
}
