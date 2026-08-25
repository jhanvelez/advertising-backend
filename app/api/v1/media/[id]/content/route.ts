import { MediaController } from '@/src/contexts/advertising/infrastructure/http/MediaController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** GET /api/v1/media/:id/content - descarga/streaming del archivo. */
export const GET = withApiHandler<Context>(async (request, { params }) =>
  MediaController.download(request, (await params).id),
);
