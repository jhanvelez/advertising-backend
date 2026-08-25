import { AuthController } from '@/src/contexts/iam/infrastructure/http/AuthController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** PATCH /api/v1/auth/me/password */
export const PATCH = withApiHandler((request) => AuthController.changeOwnPassword(request));
