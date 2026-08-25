import { NotFoundError } from '@/src/shared/domain/errors';

import type { MediaAsset } from '@/src/contexts/advertising/domain/media/MediaAsset';
import { MediaAssetId } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { MediaContent, MediaStorage } from '@/src/contexts/advertising/domain/ports/MediaStorage';

export interface StreamMediaInput {
  id: string;
  range?: { start: number; end?: number };
}

export interface StreamMediaOutput {
  asset: MediaAsset;
  content: MediaContent;
}

/**
 * Entrega el binario para que el reproductor lo descargue o lo reproduzca por
 * streaming (soporta peticiones Range para videos largos).
 */
export class StreamMedia {
  constructor(
    private readonly assets: MediaAssetRepository,
    private readonly storage: MediaStorage,
  ) {}

  async execute(input: StreamMediaInput): Promise<StreamMediaOutput> {
    const asset = await this.assets.findById(new MediaAssetId(input.id));
    if (!asset) throw new NotFoundError('Archivo', input.id);

    const content = await this.storage.read(asset.storageKey, input.range);

    return { asset, content };
  }
}
