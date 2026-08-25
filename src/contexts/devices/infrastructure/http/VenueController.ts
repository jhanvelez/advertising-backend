import type { NextRequest } from 'next/server';

import { PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { created, noContent, ok, paginated } from '@/src/shared/infrastructure/http/ApiResponse';
import { parseJsonBody, parseQuery } from '@/src/shared/infrastructure/http/HttpRequest';
import { requireRole, requireUser } from '@/src/shared/infrastructure/http/guards';

import { createVenueSchema, listVenuesQuerySchema, updateVenueSchema } from './schemas';

/** CRUD de centros comerciales. Lectura para cualquier usuario; escritura MANAGER+. */
export const VenueController = {
  async list(request: NextRequest) {
    await requireUser(request);

    const query = parseQuery(request, listVenuesQuerySchema);

    const result = await getContainer().devices.listVenues.execute(
      { search: query.search, includeDeleted: query.includeDeleted === 'true' },
      PageRequest.of(query.page, query.perPage),
    );

    return paginated(result);
  },

  async create(request: NextRequest) {
    await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, createVenueSchema);

    return created(await getContainer().devices.createVenue.execute(body));
  },

  async find(request: NextRequest, id: string) {
    await requireUser(request);

    return ok(await getContainer().devices.findVenue.execute(id));
  },

  async update(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, updateVenueSchema);

    return ok(await getContainer().devices.updateVenue.execute({ id, ...body }));
  },

  async remove(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    await getContainer().devices.deleteVenue.execute(id);

    return noContent();
  },
};
