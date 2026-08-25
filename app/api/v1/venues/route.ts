import { VenueController } from '@/src/contexts/devices/infrastructure/http/VenueController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/venues - centros comerciales. */
export const GET = withApiHandler((request) => VenueController.list(request));

/** POST /api/v1/venues */
export const POST = withApiHandler((request) => VenueController.create(request));
