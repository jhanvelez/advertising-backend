import { NotFoundError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';

import { CampaignId } from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';

/**
 * Borrado logico. La campana deja de aparecer en el panel y en las pantallas,
 * pero se conserva el historico (y el archivo asociado sigue disponible para
 * otras campanas).
 */
export class DeleteCampaign {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<void> {
    const campaign = await this.campaigns.findById(new CampaignId(id));
    if (!campaign) throw new NotFoundError('Campana', id);

    campaign.softDelete(this.clock.now());
    await this.campaigns.save(campaign);
  }
}
