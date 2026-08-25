import type { Screen } from '@/src/contexts/devices/domain/screen/Screen';
import type {
  ScreenOrientationValue,
  ScreenStatusValue,
} from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

export interface ScreenDto {
  id: string;
  venueId: string;
  name: string;
  orientation: ScreenOrientationValue;
  resolution: { width: number; height: number };
  status: ScreenStatusValue;
  lastSeenAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/** El hash de la llave nunca sale del backend. */
export function toScreenDto(screen: Screen): ScreenDto {
  const data = screen.toPrimitives();

  return {
    id: data.id,
    venueId: data.venueId,
    name: data.name,
    orientation: data.orientation,
    resolution: { width: data.widthPx, height: data.heightPx },
    status: data.status,
    lastSeenAt: data.lastSeenAt ? data.lastSeenAt.toISOString() : null,
    createdAt: data.createdAt.toISOString(),
    updatedAt: data.updatedAt.toISOString(),
    deletedAt: data.deletedAt ? data.deletedAt.toISOString() : null,
  };
}
