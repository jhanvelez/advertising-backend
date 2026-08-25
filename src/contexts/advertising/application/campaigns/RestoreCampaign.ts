import { NotFoundError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';

import { toCampaignDto, type CampaignDto } from '@/src/contexts/advertising/application/dto/CampaignDto';
import { CampaignId } from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';

/** Deshace un borrado logico. */
export class RestoreCampaign {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly assets: MediaAssetRepository,
    private readonly clock: Clock,
    private readonly baseUrl: string,
  ) {}

  async execute(id: string): Promise<CampaignDto> {
    const campaign = await this.campaigns.findById(new CampaignId(id), { includeDeleted: true });
    if (!campaign) throw new NotFoundError('Campana', id);

    const now = this.clock.now();
    campaign.restore(now);

    await this.campaigns.save(campaign);

    const media = await this.assets.findById(campaign.mediaAssetId);

    return toCampaignDto(campaign, { now, baseUrl: this.baseUrl, media });
  }
}
