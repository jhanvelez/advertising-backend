import type { NextRequest } from 'next/server';

import { PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { created, noContent, ok, paginated } from '@/src/shared/infrastructure/http/ApiResponse';
import { parseJsonBody, parseQuery } from '@/src/shared/infrastructure/http/HttpRequest';
import { requireRole, requireUser } from '@/src/shared/infrastructure/http/guards';

import {
  changeStatusSchema,
  createCampaignSchema,
  listCampaignsQuerySchema,
  toDate,
  toStatusList,
  updateCampaignSchema,
} from './schemas';

/** CRUD de campanas publicitarias. Lectura para cualquier usuario; escritura MANAGER+. */
export const CampaignController = {
  /** GET /api/v1/campaigns */
  async list(request: NextRequest) {
    await requireUser(request);

    const query = parseQuery(request, listCampaignsQuerySchema);

    const result = await getContainer().advertising.searchCampaigns.execute(
      {
        search: query.search,
        statuses: toStatusList(query.status),
        screenId: query.screenId,
        venueId: query.venueId,
        gender: query.gender,
        ageGroup: query.ageGroup,
        availableAt:
          query.available === 'true' ? (toDate(query.availableAt) ?? new Date()) : toDate(query.availableAt),
        startsAfter: toDate(query.startsAfter),
        endsBefore: toDate(query.endsBefore),
        includeDeleted: query.includeDeleted === 'true',
      },
      PageRequest.of(query.page, query.perPage),
    );

    return paginated(result);
  },

  /** POST /api/v1/campaigns */
  async create(request: NextRequest) {
    const user = await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, createCampaignSchema);

    const campaign = await getContainer().advertising.createCampaign.execute({
      ...body,
      createdBy: user.id.value,
    });

    return created(campaign);
  },

  /** GET /api/v1/campaigns/:id */
  async find(request: NextRequest, id: string) {
    await requireUser(request);

    const includeDeleted = request.nextUrl.searchParams.get('includeDeleted') === 'true';

    return ok(await getContainer().advertising.findCampaign.execute(id, { includeDeleted }));
  },

  /** PATCH /api/v1/campaigns/:id */
  async update(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, updateCampaignSchema);

    return ok(await getContainer().advertising.updateCampaign.execute({ id, ...body }));
  },

  /** PATCH /api/v1/campaigns/:id/status */
  async changeStatus(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    const body = await parseJsonBody(request, changeStatusSchema);

    return ok(await getContainer().advertising.changeCampaignStatus.execute(id, body.status));
  },

  /** POST /api/v1/campaigns/:id/restore */
  async restore(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    return ok(await getContainer().advertising.restoreCampaign.execute(id));
  },

  /** DELETE /api/v1/campaigns/:id - borrado logico. */
  async remove(request: NextRequest, id: string) {
    await requireRole(request, 'MANAGER');

    await getContainer().advertising.deleteCampaign.execute(id);

    return noContent();
  },
};
