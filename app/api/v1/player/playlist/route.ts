import { PlayerController } from '@/src/contexts/advertising/infrastructure/http/PlayerController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/player/playlist - contenido vigente para la pantalla. */
export const GET = withApiHandler((request) => PlayerController.playlist(request));
