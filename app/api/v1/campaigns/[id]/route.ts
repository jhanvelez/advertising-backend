import { CampaignController } from '@/src/contexts/advertising/infrastructure/http/CampaignController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

export const GET = withApiHandler<Context>(async (request, { params }) =>
  CampaignController.find(request, (await params).id),
);

export const PATCH = withApiHandler<Context>(async (request, { params }) =>
  CampaignController.update(request, (await params).id),
);

export const DELETE = withApiHandler<Context>(async (request, { params }) =>
  CampaignController.remove(request, (await params).id),
);
