import { CampaignController } from '@/src/contexts/advertising/infrastructure/http/CampaignController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/v1/campaigns/:id/status - pausar, activar, archivar. */
export const PATCH = withApiHandler<Context>(async (request, { params }) =>
  CampaignController.changeStatus(request, (await params).id),
);
