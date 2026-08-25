import type { Clock } from '@/src/shared/domain/ports/Clock';

import { toMediaAssetDto } from '@/src/contexts/advertising/application/dto/MediaAssetDto';
import {
  fingerprint,
  type PlaylistDto,
  type PlaylistItemDto,
} from '@/src/contexts/advertising/application/dto/PlaylistDto';
import type {
  AgeGroupValue,
  TargetGenderValue,
} from '@/src/contexts/advertising/domain/campaign/TargetAudience';
import type { MediaAsset } from '@/src/contexts/advertising/domain/media/MediaAsset';
import type { CampaignRepository } from '@/src/contexts/advertising/domain/ports/CampaignRepository';
import type { MediaAssetRepository } from '@/src/contexts/advertising/domain/ports/MediaAssetRepository';
import type { Screen } from '@/src/contexts/devices/domain/screen/Screen';

export interface GetScreenPlaylistInput {
  screen: Screen;
  /** Permite simular otro instante (util para pruebas del reproductor). */
  at?: Date;
  gender?: TargetGenderValue;
  ageGroup?: AgeGroupValue;
}

/**
 * Devuelve unicamente la publicidad disponible para una pantalla en este
 * momento: estado emitible + vigencia vigente + pantalla asignada.
 *
 * Es el endpoint que consume la aplicacion Electron para descargar contenido.
 */
export class GetScreenPlaylist {
  constructor(
    private readonly campaigns: CampaignRepository,
    private readonly assets: MediaAssetRepository,
    private readonly clock: Clock,
    private readonly baseUrl: string,
  ) {}

  async execute(input: GetScreenPlaylistInput): Promise<PlaylistDto> {
    const at = input.at ?? this.clock.now();

    const available = await this.campaigns.findAvailable({
      at,
      screenId: input.screen.id,
      gender: input.gender,
      ageGroup: input.ageGroup,
    });

    const media = await this.assets.findManyByIds(available.map((campaign) => campaign.mediaAssetId));
    const byId = new Map<string, MediaAsset>(media.map((asset) => [asset.id.value, asset]));

    const items: PlaylistItemDto[] = [];

    for (const campaign of available) {
      const asset = byId.get(campaign.mediaAssetId.value);
      if (!asset) continue;

      items.push({
        campaignId: campaign.id.value,
        name: campaign.name,
        description: campaign.description,
        priority: campaign.priority,
        durationSeconds: asset.playbackSecondsOr(campaign.displayDurationSeconds),
        targeting: {
          gender: campaign.audience.gender.value,
          ageGroups: campaign.audience.ageGroups.toArray(),
        },
        schedule: {
          startsAt: campaign.schedule.start.toISOString(),
          endsAt: campaign.schedule.end.toISOString(),
          remainingSeconds: campaign.schedule.remainingSecondsAt(at),
        },
        media: toMediaAssetDto(asset, this.baseUrl),
      });
    }

    const screen = input.screen.toPrimitives();

    return {
      screen: {
        id: screen.id,
        name: screen.name,
        venueId: screen.venueId,
        orientation: screen.orientation,
        resolution: { width: screen.widthPx, height: screen.heightPx },
      },
      at: at.toISOString(),
      generatedAt: this.clock.now().toISOString(),
      syncToken: fingerprint(
        items.map((item) => `${item.campaignId}:${item.media.checksumSha256}:${item.durationSeconds}`),
      ),
      itemCount: items.length,
      totalDurationSeconds: items.reduce((total, item) => total + item.durationSeconds, 0),
      items,
    };
  }
}
