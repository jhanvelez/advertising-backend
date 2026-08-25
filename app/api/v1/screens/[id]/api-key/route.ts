import { ScreenController } from '@/src/contexts/devices/infrastructure/http/ScreenController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** POST /api/v1/screens/:id/api-key - rota la llave del reproductor. */
export const POST = withApiHandler<Context>(async (request, { params }) =>
  ScreenController.rotateApiKey(request, (await params).id),
);
