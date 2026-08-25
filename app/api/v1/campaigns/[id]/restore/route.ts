import { CampaignController } from '@/src/contexts/advertising/infrastructure/http/CampaignController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** POST /api/v1/campaigns/:id/restore - deshace el borrado logico. */
export const POST = withApiHandler<Context>(async (request, { params }) =>
  CampaignController.restore(request, (await params).id),
);
