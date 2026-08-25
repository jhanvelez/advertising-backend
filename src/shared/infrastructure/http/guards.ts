import type { NextRequest } from 'next/server';

import { ForbiddenError, UnauthorizedError } from '@/src/shared/domain/errors';
import { getContainer } from '@/src/shared/infrastructure/di/container';
import { extractBearerToken, extractDeviceKey } from '@/src/shared/infrastructure/http/HttpRequest';

import type { User } from '@/src/contexts/iam/domain/user/User';
import type { UserRoleValue } from '@/src/contexts/iam/domain/user/UserRole';
import type { Screen } from '@/src/contexts/devices/domain/screen/Screen';

/** Exige un access token valido y devuelve el usuario autenticado. */
export async function requireUser(request: NextRequest): Promise<User> {
  const token = extractBearerToken(request);
  if (!token) {
    throw new UnauthorizedError('Falta el encabezado Authorization: Bearer <token>', 'MISSING_TOKEN');
  }

  return getContainer().iam.authenticate.execute(token);
}

/** Exige un rol minimo dentro de la jerarquia VIEWER < MANAGER < ADMIN. */
export async function requireRole(request: NextRequest, minimumRole: UserRoleValue): Promise<User> {
  const user = await requireUser(request);

  if (!user.role.atLeast(minimumRole)) {
    throw new ForbiddenError(
      `Se requiere el rol ${minimumRole} o superior para esta operacion`,
      'INSUFFICIENT_ROLE',
    );
  }

  return user;
}

/** Exige la llave de dispositivo (X-Device-Key) de una pantalla activa. */
export async function requireScreen(request: NextRequest): Promise<Screen> {
  const apiKey = extractDeviceKey(request);
  if (!apiKey) {
    throw new UnauthorizedError('Falta el encabezado X-Device-Key', 'MISSING_DEVICE_KEY');
  }

  return getContainer().devices.authenticateScreen.execute(apiKey);
}

/**
 * Acepta la llave de la pantalla o un access token de usuario. Lo usan los
 * endpoints que sirven contenido tanto al reproductor como al panel.
 */
export async function requireScreenOrUser(request: NextRequest): Promise<
  { kind: 'screen'; screen: Screen } | { kind: 'user'; user: User }
> {
  if (extractDeviceKey(request)) {
    return { kind: 'screen', screen: await requireScreen(request) };
  }

  return { kind: 'user', user: await requireUser(request) };
}
