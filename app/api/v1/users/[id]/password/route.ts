import { UserController } from '@/src/contexts/iam/infrastructure/http/UserController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/v1/users/:id/password - reinicio administrativo. */
export const PATCH = withApiHandler<Context>(async (request, { params }) =>
  UserController.resetPassword(request, (await params).id),
);
