import { PlayerController } from '@/src/contexts/advertising/infrastructure/http/PlayerController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** POST /api/v1/player/heartbeat */
export const POST = withApiHandler((request) => PlayerController.heartbeat(request));
