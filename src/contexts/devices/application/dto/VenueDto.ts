import type { Venue } from '@/src/contexts/devices/domain/venue/Venue';

export interface VenueDto {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export function toVenueDto(venue: Venue): VenueDto {
  const data = venue.toPrimitives();

  return {
    id: data.id,
    name: data.name,
    address: data.address,
    city: data.city,
    createdAt: data.createdAt.toISOString(),
    updatedAt: data.updatedAt.toISOString(),
    deletedAt: data.deletedAt ? data.deletedAt.toISOString() : null,
  };
}
