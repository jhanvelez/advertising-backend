import { AuthController } from '@/src/contexts/iam/infrastructure/http/AuthController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** POST /api/v1/auth/register - registro de arranque (primer administrador). */
export const POST = withApiHandler((request) => AuthController.register(request));
