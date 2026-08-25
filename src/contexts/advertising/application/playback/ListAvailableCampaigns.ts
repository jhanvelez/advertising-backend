import type { Clock } from '@/src/shared/domain/ports/Clock';

import { toCampaignDto, type CampaignDto } from '@/src/contexts/advertising/application/dto/CampaignDto';
import type {
  AgeGroupValue,
  TargetGenderValue,
} from '@/src/contexts/advertising/domain/campaign/TargetAudience';
import type { MediaAsset } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

export interface ListAvailableCampaignsInput {
  at?: Date;
  screenId?: string;
  gender?: TargetGenderValue;
  ageGroup?: AgeGroupValue;
}

/**
 * Vista de "lo que se esta emitiendo ahora" para el panel administrativo.
 * Aplica exactamente la misma regla de disponibilidad que usan las pantallas.
 */
export class ListAvailableCampaigns {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly assets: MediaAssetRepository,
    private readonly clock: Clock,
    private readonly baseUrl: string,
  ) {}

  async execute(input: ListAvailableCampaignsInput): Promise<{ at: string; items: CampaignDto[] }> {
    const at = input.at ?? this.clock.now();

    const available = await this.campaigns.findAvailable({
      at,
      screenId: input.screenId ? new ScreenId(input.screenId) : undefined,
      gender: input.gender,
      ageGroup: input.ageGroup,
    });

    const media = await this.assets.findManyByIds(available.map((campaign) => campaign.mediaAssetId));
    const byId = new Map<string, MediaAsset>(media.map((asset) => [asset.id.value, asset]));

    return {
      at: at.toISOString(),
      items: available.map((campaign) =>
        toCampaignDto(campaign, {
          now: at,
          baseUrl: this.baseUrl,
          media: byId.get(campaign.mediaAssetId.value) ?? null,
        }),
      ),
    };
  }
}
