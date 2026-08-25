import { ScreenController } from '@/src/contexts/devices/infrastructure/http/ScreenController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

export const GET = withApiHandler<Context>(async (request, { params }) =>
  ScreenController.find(request, (await params).id),
);

export const PATCH = withApiHandler<Context>(async (request, { params }) =>
  ScreenController.update(request, (await params).id),
);

export const DELETE = withApiHandler<Context>(async (request, { params }) =>
  ScreenController.remove(request, (await params).id),
);
