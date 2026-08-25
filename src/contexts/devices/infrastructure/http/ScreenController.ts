import type { NextRequest } from 'next/server';

import { PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { created, noContent, ok, paginated } from '@/src/shared/infrastructure/http/ApiResponse';
import { parseJsonBody, parseQuery } from '@/src/shared/infrastructure/http/HttpRequest';
import { requireRole, requireUser } from '@/src/shared/infrastructure/http/guards';

import { createScreenSchema, listScreensQuerySchema, updateScreenSchema } from './schemas';

/**
 * CRUD de pantallas. Al crear (o rotar) se devuelve `apiKey` en texto plano:
 * es la unica vez que puede leerse y es la credencial del reproductor.
 */
export const ScreenController = {
  async list(request: NextRequest) {
    await requireUser(request);

    const query = parseQuery(request, listScreensQuerySchema);

    const result = await getContainer().devices.listScreens.execute(
      {
        search: query.search,
        venueId: query.venueId,
        status: query.status,
        includeDeleted: query.includeDeleted === 'true',
      },
      PageRequest.of(query.page, query.perPage),
    );

    return paginated(result);
  },

  async create(request: NextRequest) {
    await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, createScreenSchema);
    const result = await getContainer().devices.createScreen.execute(body);

    return created(result, {
      warning: 'Guarde la apiKey: no vuelve a mostrarse. Puede regenerarla desde /api-key.',
    });
  },

  async find(request: NextRequest, id: string) {
    await requireUser(request);

    return ok(await getContainer().devices.findScreen.execute(id));
  },

  async update(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, updateScreenSchema);

    return ok(await getContainer().devices.updateScreen.execute({ id, ...body }));
  },

  async rotateApiKey(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    const result = await getContainer().devices.rotateScreenApiKey.execute(id);

    return ok(result, { warning: 'La llave anterior quedo invalidada.' });
  },

  async remove(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    await getContainer().devices.deleteScreen.execute(id);

    return noContent();
  },
};
