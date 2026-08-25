import { NotFoundError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import { DateTimeRange } from '@/src/shared/domain/value-objects/DateTimeRange';

import { toCampaignDto, type CampaignDto } from '@/src/contexts/advertising/application/dto/CampaignDto';
import { CampaignId, CampaignStatus } from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import { TargetAudience } from '@/src/contexts/advertising/domain/campaign/TargetAudience';
import { MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { ScreenRepository } from '@/src/contexts/devices/domain/ports/ScreenRepository';
import { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

export interface UpdateCampaignInput {
  id: string;
  name?: string;
  description?: string;
  mediaAssetId?: string;
  targetGender?: string;
  ageGroups?: string[];
  screenIds?: string[];
  startsAt?: string;
  endsAt?: string;
  status?: string;
  priority?: number;
  displayDurationSeconds?: number;
}

/** Edicion parcial: solo se tocan los campos presentes en la peticion. */
export class UpdateCampaign {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly assets: MediaAssetRepository,
    private readonly screens: ScreenRepository,
    private readonly clock: Clock,
    private readonly baseUrl: string,
  ) {}

  async execute(input: UpdateCampaignInput): Promise<CampaignDto> {
    const campaign = await this.campaigns.findById(new CampaignId(input.id));
    if (!campaign) throw new NotFoundError('Campana', input.id);

    const now = this.clock.now();

    if (input.name !== undefined) campaign.rename(input.name, now);
    if (input.description !== undefined) campaign.describe(input.description, now);

    if (input.mediaAssetId !== undefined) {
      const mediaAssetId = new MediaAssetId(input.mediaAssetId);
      if (!(await this.assets.findById(mediaAssetId))) {
        throw new NotFoundError('Archivo', input.mediaAssetId);
      }
      campaign.replaceMedia(mediaAssetId, now);
    }

    if (input.targetGender !== undefined || input.ageGroups !== undefined) {
      campaign.retarget(
        TargetAudience.create(
          input.targetGender ?? campaign.audience.gender.value,
          input.ageGroups ?? campaign.audience.ageGroups.toArray(),
        ),
        now,
      );
    }

    if (input.startsAt !== undefined || input.endsAt !== undefined) {
      campaign.reschedule(
        DateTimeRange.create(
          input.startsAt ?? campaign.schedule.start,
          input.endsAt ?? campaign.schedule.end,
        ),
        now,
      );
    }

    if (input.screenIds !== undefined) {
      campaign.assignScreens(await this.resolveScreens(input.screenIds), now);
    }

    if (input.priority !== undefined) campaign.changePriority(input.priority, now);
    if (input.displayDurationSeconds !== undefined) {
      campaign.changeDisplayDuration(input.displayDurationSeconds, now);
    }
    if (input.status !== undefined) campaign.changeStatus(new CampaignStatus(input.status), now);

    await this.campaigns.save(campaign);

    const media = await this.assets.findById(campaign.mediaAssetId);

    return toCampaignDto(campaign, { now, baseUrl: this.baseUrl, media });
  }

  private async resolveScreens(rawIds: string[]): Promise<ScreenId[]> {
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
