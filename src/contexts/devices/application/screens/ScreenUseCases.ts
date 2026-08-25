import { NotFoundError, UnauthorizedError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';
import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import { toScreenDto, type ScreenDto } from '@/src/contexts/devices/application/dto/ScreenDto';
import type {
  ScreenRepository,
  ScreenSearchCriteria,
} from '@/src/contexts/devices/domain/ports/ScreenRepository';
import type { VenueRepository } from '@/src/contexts/devices/domain/ports/VenueRepository';
import { Screen } from '@/src/contexts/devices/domain/screen/Screen';
import {
  Resolution,
  ScreenId,
  ScreenOrientation,
  ScreenStatus,
} from '@/src/contexts/devices/domain/screen/ScreenValueObjects';
import { VenueId } from '@/src/contexts/devices/domain/venue/Venue';
import type { SecretGenerator } from '@/src/contexts/iam/domain/ports/TokenService';

export interface CreateScreenInput {
  venueId: string;
  name: string;
  orientation?: string;
  resolution?: { width: number; height: number };
}

/** La llave del dispositivo se devuelve una unica vez, al crearla o rotarla. */
export interface ScreenWithApiKeyDto {
  screen: ScreenDto;
  apiKey: string;
}

export class CreateScreen {
  constructor(
    private readonly screens: ScreenRepository,
    private readonly venues: VenueRepository,
    private readonly secrets: SecretGenerator,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateScreenInput): Promise<ScreenWithApiKeyDto> {
    const venueId = new VenueId(input.venueId);
    if (!(await this.venues.findById(venueId))) {
      throw new NotFoundError('Centro comercial', input.venueId);
    }

    const apiKey = this.secrets.generate(32);

    const screen = Screen.create({
      id: new ScreenId(this.ids.generate()),
      venueId,
      name: input.name,
      orientation: input.orientation ? new ScreenOrientation(input.orientation) : undefined,
      resolution: input.resolution
        ? new Resolution(input.resolution.width, input.resolution.height)
        : undefined,
      apiKeyHash: this.secrets.hash(apiKey),
      now: this.clock.now(),
    });

    await this.screens.save(screen);

    return { screen: toScreenDto(screen), apiKey };
  }
}

export class ListScreens {
  constructor(private readonly screens: ScreenRepository) {}

  async execute(criteria: ScreenSearchCriteria, page: PageRequest): Promise<Page<ScreenDto>> {
    const result = await this.screens.search(criteria, page);
    return { ...result, items: result.items.map(toScreenDto) };
  }
}

export class FindScreen {
  constructor(private readonly screens: ScreenRepository) {}

  async execute(id: string): Promise<ScreenDto> {
    const screen = await this.screens.findById(new ScreenId(id));
    if (!screen) throw new NotFoundError('Pantalla', id);

    return toScreenDto(screen);
  }
}

export interface UpdateScreenInput {
  id: string;
  name?: string;
  venueId?: string;
  orientation?: string;
  resolution?: { width: number; height: number };
  status?: string;
}

export class UpdateScreen {
  constructor(
    private readonly screens: ScreenRepository,
    private readonly venues: VenueRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateScreenInput): Promise<ScreenDto> {
    const screen = await this.screens.findById(new ScreenId(input.id));
    if (!screen) throw new NotFoundError('Pantalla', input.id);

    const now = this.clock.now();

    if (input.name !== undefined) screen.rename(input.name, now);

    if (input.venueId !== undefined) {
      const venueId = new VenueId(input.venueId);
      if (!(await this.venues.findById(venueId))) {
        throw new NotFoundError('Centro comercial', input.venueId);
      }
      screen.moveTo(venueId, now);
    }

    if (input.orientation !== undefined || input.resolution !== undefined) {
      screen.reconfigure(
        input.orientation ? new ScreenOrientation(input.orientation) : screen.orientation,
        input.resolution
          ? new Resolution(input.resolution.width, input.resolution.height)
          : screen.resolution,
        now,
      );
    }

    if (input.status !== undefined) screen.changeStatus(new ScreenStatus(input.status), now);

    await this.screens.save(screen);

    return toScreenDto(screen);
  }
}

export class RotateScreenApiKey {
  constructor(
    private readonly screens: ScreenRepository,
    private readonly secrets: SecretGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<ScreenWithApiKeyDto> {
    const screen = await this.screens.findById(new ScreenId(id));
    if (!screen) throw new NotFoundError('Pantalla', id);

    const apiKey = this.secrets.generate(32);
    screen.rotateApiKey(this.secrets.hash(apiKey), this.clock.now());

    await this.screens.save(screen);

    return { screen: toScreenDto(screen), apiKey };
  }
}

export class DeleteScreen {
  constructor(
    private readonly screens: ScreenRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<void> {
    const screen = await this.screens.findById(new ScreenId(id));
    if (!screen) throw new NotFoundError('Pantalla', id);

    screen.softDelete(this.clock.now());
    await this.screens.save(screen);
  }
}

/** Resuelve la pantalla a partir de la llave que envia el reproductor. */
export class AuthenticateScreen {
  constructor(
    private readonly screens: ScreenRepository,
    private readonly secrets: SecretGenerator,
  ) {}

  async execute(apiKey: string): Promise<Screen> {
    const invalid = new UnauthorizedError('La llave de dispositivo no es valida', 'INVALID_DEVICE_KEY');
    if (!apiKey) throw invalid;

    const screen = await this.screens.findByApiKeyHash(this.secrets.hash(apiKey));
    if (!screen || screen.isDeleted) throw invalid;

    if (!screen.canReceivePlaylist()) {
      throw new UnauthorizedError(
        `La pantalla esta en estado ${screen.status.value} y no puede reproducir`,
        'SCREEN_NOT_PLAYABLE',
      );
    }

    return screen;
  }
}

export class RegisterScreenHeartbeat {
  constructor(
    private readonly screens: ScreenRepository,
    private readonly clock: Clock,
  ) {}

  async execute(screen: Screen): Promise<{ screenId: string; lastSeenAt: string }> {
    const now = this.clock.now();
    await this.screens.touchLastSeen(screen.id, now);

    return { screenId: screen.id.value, lastSeenAt: now.toISOString() };
  }
}
