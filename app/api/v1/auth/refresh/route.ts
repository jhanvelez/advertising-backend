import { AuthController } from '@/src/contexts/iam/infrastructure/http/AuthController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** POST /api/v1/auth/refresh */
export const POST = withApiHandler((request) => AuthController.refresh(request));
