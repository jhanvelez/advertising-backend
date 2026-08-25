import type { AgeGroupValue, TargetGenderValue } from '@/src/contexts/advertising/domain/campaign/TargetAudience';

import type { MediaAssetDto } from './MediaAssetDto';

export interface PlaylistItemDto {
  campaignId: string;
  name: string;
  description: string;
  priority: number;
  /** Segundos que el reproductor debe mantener el contenido en pantalla. */
  durationSeconds: number;
  targeting: {
    gender: TargetGenderValue;
    ageGroups: AgeGroupValue[];
  };
  schedule: {
    startsAt: string;
    endsAt: string;
    remainingSeconds: number;
  };
  media: MediaAssetDto;
}

export interface PlaylistDto {
  screen: {
    id: string;
    name: string;
    venueId: string;
    orientation: string;
    resolution: { width: number; height: number };
  };
  /** Instante evaluado para decidir la disponibilidad. */
  at: string;
  generatedAt: string;
  /**
   * Huella del contenido: si no cambia, el reproductor puede conservar su
   * cache. Se expone tambien como ETag para responder 304.
   */
  syncToken: string;
  itemCount: number;
  totalDurationSeconds: number;
  items: PlaylistItemDto[];
}

/**
 * Hash FNV-1a de 32 bits en hexadecimal. Es determinista y no requiere
 * dependencias de infraestructura dentro de la capa de aplicacion.
 */
export function fingerprint(parts: readonly string[]): string {
  let hash = 0x811c9dc5;

  for (const part of parts) {
    for (let index = 0; index < part.length; index += 1) {
      hash ^= part.charCodeAt(index);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    hash ^= 0x2f;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return hash.toString(16).padStart(8, '0');
}
