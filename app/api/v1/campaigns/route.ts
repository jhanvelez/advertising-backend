import { CampaignController } from '@/src/contexts/advertising/infrastructure/http/CampaignController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/campaigns - listado con filtros y paginacion. */
export const GET = withApiHandler((request) => CampaignController.list(request));

/** POST /api/v1/campaigns */
export const POST = withApiHandler((request) => CampaignController.create(request));
