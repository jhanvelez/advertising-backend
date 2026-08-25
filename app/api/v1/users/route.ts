import { UserController } from '@/src/contexts/iam/infrastructure/http/UserController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** GET /api/v1/users - listado paginado (ADMIN). */
export const GET = withApiHandler((request) => UserController.list(request));

/** POST /api/v1/users - alta de usuario (ADMIN). */
export const POST = withApiHandler((request) => UserController.create(request));
