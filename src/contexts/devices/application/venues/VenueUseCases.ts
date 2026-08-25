import { BusinessRuleError, ConflictError, NotFoundError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';
import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import { toVenueDto, type VenueDto } from '@/src/contexts/devices/application/dto/VenueDto';
import type {
  VenueRepository,
  VenueSearchCriteria,
} from '@/src/contexts/devices/domain/ports/VenueRepository';
import { Venue, VenueId } from '@/src/contexts/devices/domain/venue/Venue';

export interface CreateVenueInput {
  name: string;
  address?: string | null;
  city?: string | null;
}

export class CreateVenue {
  constructor(
    private readonly venues: VenueRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateVenueInput): Promise<VenueDto> {
    if (await this.venues.findByName(input.name)) {
      throw new ConflictError('Ya existe un centro comercial con ese nombre', 'VENUE_ALREADY_EXISTS');
    }

    const venue = Venue.create({
      id: new VenueId(this.ids.generate()),
      name: input.name,
      address: input.address,
      city: input.city,
      now: this.clock.now(),
    });

    await this.venues.save(venue);

    return toVenueDto(venue);
  }
}

export class ListVenues {
  constructor(private readonly venues: VenueRepository) {}

  async execute(criteria: VenueSearchCriteria, page: PageRequest): Promise<Page<VenueDto>> {
    const result = await this.venues.search(criteria, page);
    return { ...result, items: result.items.map(toVenueDto) };
  }
}

export class FindVenue {
  constructor(private readonly venues: VenueRepository) {}

  async execute(id: string): Promise<VenueDto> {
    const venue = await this.venues.findById(new VenueId(id));
    if (!venue) throw new NotFoundError('Centro comercial', id);

    return toVenueDto(venue);
  }
}

export interface UpdateVenueInput {
  id: string;
  name?: string;
  address?: string | null;
  city?: string | null;
}

export class UpdateVenue {
  constructor(
    private readonly venues: VenueRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateVenueInput): Promise<VenueDto> {
    const venue = await this.venues.findById(new VenueId(input.id));
    if (!venue) throw new NotFoundError('Centro comercial', input.id);

    const now = this.clock.now();

    if (input.name !== undefined && input.name.trim() !== venue.name) {
      const twin = await this.venues.findByName(input.name);
      if (twin && twin.id.value !== venue.id.value) {
        throw new ConflictError('Ya existe un centro comercial con ese nombre', 'VENUE_ALREADY_EXISTS');
      }
      venue.rename(input.name, now);
    }

    if (input.address !== undefined || input.city !== undefined) {
      venue.relocate(input.address, input.city, now);
    }

    await this.venues.save(venue);

    return toVenueDto(venue);
  }
}

/** Borrado logico. Se bloquea si el centro comercial todavia tiene pantallas. */
export class DeleteVenue {
  constructor(
    private readonly venues: VenueRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<void> {
    const venue = await this.venues.findById(new VenueId(id));
    if (!venue) throw new NotFoundError('Centro comercial', id);

    const screens = await this.venues.countScreens(venue.id);
    if (screens > 0) {
      throw new BusinessRuleError(
        `No se puede eliminar: el centro comercial tiene ${screens} pantalla(s) asociada(s)`,
        'VENUE_HAS_SCREENS',
        { screens },
      );
    }

    venue.softDelete(this.clock.now());
    await this.venues.save(venue);
  }
}
