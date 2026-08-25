import { ScreenController } from '@/src/contexts/devices/infrastructure/http/ScreenController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/screens - pantallas registradas. */
export const GET = withApiHandler((request) => ScreenController.list(request));

/** POST /api/v1/screens - devuelve la apiKey del dispositivo una sola vez. */
export const POST = withApiHandler((request) => ScreenController.create(request));
