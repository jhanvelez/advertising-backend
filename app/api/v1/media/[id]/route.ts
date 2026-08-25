import { MediaController } from '@/src/contexts/advertising/infrastructure/http/MediaController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** DELETE /api/v1/media/:id */
export const DELETE = withApiHandler<Context>(async (request, { params }) =>
  MediaController.remove(request, (await params).id),
);
