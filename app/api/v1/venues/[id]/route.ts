import { VenueController } from '@/src/contexts/devices/infrastructure/http/VenueController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

export const GET = withApiHandler<Context>(async (request, { params }) =>
  VenueController.find(request, (await params).id),
);

export const PATCH = withApiHandler<Context>(async (request, { params }) =>
  VenueController.update(request, (await params).id),
);

export const DELETE = withApiHandler<Context>(async (request, { params }) =>
  VenueController.remove(request, (await params).id),
);
