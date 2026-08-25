import type { NextRequest } from 'next/server';

import { NotFoundError, ValidationError } from '@/src/shared/domain/errors';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { ok } from '@/src/shared/infrastructure/http/ApiResponse';
import { parseQuery } from '@/src/shared/infrastructure/http/HttpRequest';
import { requireScreen, requireScreenOrUser, requireUser } from '@/src/shared/infrastructure/http/guards';

import { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

import { availabilityQuerySchema, toDate } from './schemas';

/**
 * Endpoints que consume la aplicacion Electron instalada en cada maquina.
 *
 * La pantalla se identifica con `X-Device-Key`; un usuario del panel tambien
 * puede consultarlos indicando `screenId` para previsualizar lo que se emite.
 */
export const PlayerController = {
  /** GET /api/v1/player/playlist - solo publicidad disponible en este momento. */
  async playlist(request: NextRequest) {
    const query = parseQuery(request, availabilityQuerySchema);
    const container = getContainer();

    const identity = await requireScreenOrUser(request);

    let screen;
    if (identity.kind === 'screen') {
      screen = identity.screen;
    } else {
      if (!query.screenId) {
        throw new ValidationError(
          'Indique screenId para consultar la playlist con un token de usuario',
          undefined,
          'SCREEN_ID_REQUIRED',
        );
      }
      screen = await container.devices.screenRepository.findById(new ScreenId(query.screenId));
      if (!screen) throw new NotFoundError('Pantalla', query.screenId);
    }

    const playlist = await container.advertising.getScreenPlaylist.execute({
      screen,
      at: toDate(query.at),
      gender: query.gender,
      ageGroup: query.ageGroup,
    });

    const etag = `"${playlist.syncToken}"`;
    if (request.headers.get('if-none-match') === etag) {
      return new Response(null, { status: 304, headers: { ETag: etag } });
    }

    return ok(playlist, undefined, {
      headers: { ETag: etag, 'Cache-Control': 'no-cache' },
    });
  },

  /** POST /api/v1/player/heartbeat - la pantalla reporta que sigue viva. */
  async heartbeat(request: NextRequest) {
    const screen = await requireScreen(request);

    return ok(await getContainer().devices.registerHeartbeat.execute(screen));
  },

  /**
   * GET /api/v1/campaigns/available - misma regla de disponibilidad, pero
   * con la vista del panel (requiere token de usuario).
   */
  async available(request: NextRequest) {
    await requireUser(request);

    const query = parseQuery(request, availabilityQuerySchema);

    const result = await getContainer().advertising.listAvailableCampaigns.execute({
      at: toDate(query.at),
      screenId: query.screenId,
      gender: query.gender,
      ageGroup: query.ageGroup,
    });

    return ok(result.items, { at: result.at, total: result.items.length });
  },
};
