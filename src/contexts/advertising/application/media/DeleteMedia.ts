import { BusinessRuleError, NotFoundError } from '@/src/shared/domain/errors';

import { MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { MediaStorage } from '@/src/contexts/advertising/domain/ports/MediaStorage';

/** Borra el binario y su metadato. Se bloquea si alguna campana lo usa. */
export class DeleteMedia {
  constructor(
    private readonly assets: MediaAssetRepository,
    private readonly campaigns: CampaignRepository,
    private readonly storage: MediaStorage,
  ) {}

  async execute(id: string): Promise<void> {
    const assetId = new MediaAssetId(id);

    const asset = await this.assets.findById(assetId);
    if (!asset) throw new NotFoundError('Archivo', id);

    const usages = await this.campaigns.countUsingMedia(assetId);
    if (usages > 0) {
      throw new BusinessRuleError(
        `No se puede eliminar: ${usages} campana(s) usan este archivo (incluidas las eliminadas)`,
        'MEDIA_IN_USE',
        { campaigns: usages },
      );
    }

    await this.assets.delete(assetId);
    await this.storage.remove(asset.storageKey).catch(() => undefined);
  }
}
