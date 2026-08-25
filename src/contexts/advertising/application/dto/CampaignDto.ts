import type { Campaign } from '@/src/contexts/advertising/domain/campaign/Campaign';
import {
  CAMPAIGN_STATUS_LABELS,
  type AvailabilityState,
  type CampaignStatusValue,
} from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import type {
  AgeGroupValue,
  TargetGenderValue,
} from '@/src/contexts/advertising/domain/campaign/TargetAudience';
import type { MediaAsset } from '@/src/contexts/advertising/domain/media/MediaAsset';

import { toMediaAssetDto, type MediaAssetDto } from './MediaAssetDto';

export interface CampaignDto {
  id: string;
  name: string;
  description: string;
  status: CampaignStatusValue;
  statusLabel: string;
  /** Disponibilidad calculada en el instante de la consulta. */
  availability: AvailabilityState;
  priority: number;
  displayDurationSeconds: number;
  targeting: {
    gender: TargetGenderValue;
    ageGroups: AgeGroupValue[];
    coversAllAgeGroups: boolean;
  };
  schedule: {
    startsAt: string;
    endsAt: string;
    remainingSeconds: number;
  };
  screenIds: string[];
  mediaAssetId: string;
  media: MediaAssetDto | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export function toCampaignDto(
  campaign: Campaign,
  options: { now: Date; baseUrl: string; media?: MediaAsset | null },
): CampaignDto {
  const data = campaign.toPrimitives();

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    status: data.status,
    statusLabel: CAMPAIGN_STATUS_LABELS[data.status],
    availability: campaign.availabilityAt(options.now),
    priority: data.priority,
    displayDurationSeconds: data.displayDurationSeconds,
    targeting: {
      gender: data.targetGender,
      ageGroups: data.ageGroups,
      coversAllAgeGroups: campaign.audience.ageGroups.coversEveryone,
    },
    schedule: {
      startsAt: data.startsAt.toISOString(),
      endsAt: data.endsAt.toISOString(),
      remainingSeconds: campaign.schedule.remainingSecondsAt(options.now),
    },
    screenIds: data.screenIds,
    mediaAssetId: data.mediaAssetId,
    media: options.media ? toMediaAssetDto(options.media, options.baseUrl) : null,
    createdBy: data.createdBy,
    createdAt: data.createdAt.toISOString(),
    updatedAt: data.updatedAt.toISOString(),
    deletedAt: data.deletedAt ? data.deletedAt.toISOString() : null,
  };
}
