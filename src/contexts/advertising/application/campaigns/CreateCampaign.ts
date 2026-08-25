import { NotFoundError, ValidationError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';
import { DateTimeRange } from '@/src/shared/domain/value-objects/DateTimeRange';

import { toCampaignDto, type CampaignDto } from '@/src/contexts/advertising/application/dto/CampaignDto';
import { Campaign } from '@/src/contexts/advertising/domain/campaign/Campaign';
import { CampaignId, CampaignStatus } from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import { TargetAudience } from '@/src/contexts/advertising/domain/campaign/TargetAudience';
import { MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { ScreenRepository } from '@/src/contexts/devices/domain/ports/ScreenRepository';
import { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

export interface CreateCampaignInput {
  name: string;
  description: string;
  mediaAssetId: string;
  targetGender: string;
  ageGroups: string[];
  screenIds: string[];
  startsAt: string;
  endsAt: string;
  status?: string;
  priority?: number;
  displayDurationSeconds?: number;
  createdBy: string | null;
}

/** Alta de campana: valida contenido, pantallas y vigencia antes de persistir. */
export class CreateCampaign {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly assets: MediaAssetRepository,
    private readonly screens: ScreenRepository,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly baseUrl: string,
  ) {}

  async execute(input: CreateCampaignInput): Promise<CampaignDto> {
    const now = this.clock.now();

    const mediaAssetId = new MediaAssetId(input.mediaAssetId);
    const media = await this.assets.findById(mediaAssetId);
    if (!media) throw new NotFoundError('Archivo', input.mediaAssetId);

    const screenIds = await this.resolveScreens(input.screenIds);

    const campaign = Campaign.create({
      id: new CampaignId(this.ids.generate()),
      name: input.name,
      description: input.description,
      mediaAssetId,
      audience: TargetAudience.create(input.targetGender, input.ageGroups),
      schedule: DateTimeRange.create(input.startsAt, input.endsAt),
      status: input.status ? new CampaignStatus(input.status) : undefined,
      priority: input.priority,
      displayDurationSeconds: input.displayDurationSeconds,
      screenIds,
      createdBy: input.createdBy,
      now,
    });

    await this.campaigns.save(campaign);

    return toCampaignDto(campaign, { now, baseUrl: this.baseUrl, media });
  }

  /** Verifica que todas las pantallas existan y esten activas. */
  private async resolveScreens(rawIds: string[]): Promise<ScreenId[]> {
    if (!Array.isArray(rawIds) || rawIds.length === 0) {
      throw new ValidationError('Debe asignar al menos una pantalla a la campana');
    }

    const ids = rawIds.map((id) => new ScreenId(id));
    const found = await this.screens.findManyByIds(ids);
    const foundIds = new Set(found.map((screen) => screen.id.value));
    const missing = ids.filter((id) => !foundIds.has(id.value));

    if (missing.length > 0) {
      throw new NotFoundError('Pantalla', missing.map((id) => id.value).join(', '));
    }

    return ids;
  }
}
