import type { MediaAsset, MediaAssetId } from '../media/MediaAsset';

export interface MediaAssetRepository {
  save(asset: MediaAsset): Promise<void>;
  findById(id: MediaAssetId): Promise<MediaAsset | null>;
  findManyByIds(ids: readonly MediaAssetId[]): Promise<MediaAsset[]>;
  delete(id: MediaAssetId): Promise<void>;
}
