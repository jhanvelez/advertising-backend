import { UserController } from '@/src/contexts/iam/infrastructure/http/UserController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

type Context = { params: Promise<{ id: string }> };

/** GET /api/v1/users/:id */
export const GET = withApiHandler<Context>(async (request, { params }) =>
  UserController.find(request, (await params).id),
);

/** PATCH /api/v1/users/:id */
export const PATCH = withApiHandler<Context>(async (request, { params }) =>
  UserController.update(request, (await params).id),
);

/** DELETE /api/v1/users/:id */
export const DELETE = withApiHandler<Context>(async (request, { params }) =>
  UserController.remove(request, (await params).id),
);
