import type { NextRequest } from 'next/server';

import { PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { created, noContent, ok, paginated } from '@/src/shared/infrastructure/http/ApiResponse';
import { parseJsonBody, parseQuery } from '@/src/shared/infrastructure/http/HttpRequest';
import { requireRole } from '@/src/shared/infrastructure/http/guards';

import { changePasswordSchema, createUserSchema, listUsersQuerySchema, updateUserSchema } from './schemas';

/** CRUD de usuarios. Todas las operaciones exigen rol ADMIN. */
export const UserController = {
  /** GET /api/v1/users */
  async list(request: NextRequest) {
    await requireRole(request, 'ADMIN');

    const query = parseQuery(request, listUsersQuerySchema);
    const page = PageRequest.of(query.page, query.perPage);

    const result = await getContainer().iam.listUsers.execute(
      {
        search: query.search,
        role: query.role,
        status: query.status,
        includeDeleted: query.includeDeleted === 'true',
      },
      page,
    );

    return paginated(result);
  },

  /** POST /api/v1/users */
  async create(request: NextRequest) {
    await requireRole(request, 'ADMIN');

    const body = await parseJsonBody(request, createUserSchema);
    const user = await getContainer().iam.createUser.execute(body);

    return created(user);
  },

  /** GET /api/v1/users/:id */
  async find(request: NextRequest, id: string) {
    await requireRole(request, 'ADMIN');

    return ok(await getContainer().iam.findUser.execute(id));
  },

  /** PATCH /api/v1/users/:id */
  async update(request: NextRequest, id: string) {
    await requireRole(request, 'ADMIN');

    const body = await parseJsonBody(request, updateUserSchema);
    const user = await getContainer().iam.updateUser.execute({ id, ...body });

    return ok(user);
  },

  /** PATCH /api/v1/users/:id/password - reinicio administrativo de contrasena. */
  async resetPassword(request: NextRequest, id: string) {
    await requireRole(request, 'ADMIN');

    const body = await parseJsonBody(request, changePasswordSchema);

    await getContainer().iam.changePassword.execute({
      userId: id,
      newPassword: body.newPassword,
      requireCurrentPassword: false,
    });

    return noContent();
  },

  /** DELETE /api/v1/users/:id - borrado logico. */
  async remove(request: NextRequest, id: string) {
    const actor = await requireRole(request, 'ADMIN');

    await getContainer().iam.deleteUser.execute({ id, actorId: actor.id.value });

    return noContent();
  },
};
