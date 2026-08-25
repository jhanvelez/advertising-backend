import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import { toCampaignDto, type CampaignDto } from '@/src/contexts/advertising/application/dto/CampaignDto';
import type {
  CampaignRepository,
  CampaignSearchCriteria,
} from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { MediaAsset } from '@/src/contexts/advertising/domain/media/MediaAsset';

/**
 * Listado paginado del panel. Carga los archivos asociados en una sola consulta
 * para evitar el problema N+1.
 */
export class SearchCampaigns {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly assets: MediaAssetRepository,
    private readonly clock: Clock,
    private readonly baseUrl: string,
  ) {}

  async execute(criteria: CampaignSearchCriteria, page: PageRequest): Promise<Page<CampaignDto>> {
    const result = await this.campaigns.search(criteria, page);
    const now = this.clock.now();

    const media = await this.assets.findManyByIds(result.items.map((campaign) => campaign.mediaAssetId));
    const byId = new Map<string, MediaAsset>(media.map((asset) => [asset.id.value, asset]));

    return {
      ...result,
      items: result.items.map((campaign) =>
        toCampaignDto(campaign, {
          now,
          baseUrl: this.baseUrl,
          media: byId.get(campaign.mediaAssetId.value) ?? null,
        }),
      ),
    };
  }
}
