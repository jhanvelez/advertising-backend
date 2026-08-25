import { AuthController } from '@/src/contexts/iam/infrastructure/http/AuthController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** POST /api/v1/auth/logout */
export const POST = withApiHandler((request) => AuthController.logout(request));
