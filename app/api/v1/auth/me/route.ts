import { AuthController } from '@/src/contexts/iam/infrastructure/http/AuthController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/auth/me */
export const GET = withApiHandler((request) => AuthController.me(request));
