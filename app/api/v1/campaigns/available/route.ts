import { PlayerController } from '@/src/contexts/advertising/infrastructure/http/PlayerController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/campaigns/available - solo lo que esta disponible ahora mismo. */
export const GET = withApiHandler((request) => PlayerController.available(request));
