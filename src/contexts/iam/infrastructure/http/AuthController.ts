import type { NextRequest } from 'next/server';

import { getContainer } from '@/src/shared/infrastructure/di/container';
import { created, noContent, ok } from '@/src/shared/infrastructure/http/ApiResponse';
import { parseJsonBody } from '@/src/shared/infrastructure/http/HttpRequest';
import { requireUser } from '@/src/shared/infrastructure/http/guards';

import { toUserDto } from '@/src/contexts/iam/application/dto/UserDto';

import {
  changePasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
} from './schemas';

function userAgentOf(request: NextRequest): string | null {
  return request.headers.get('user-agent');
}

/** Adaptador HTTP de autenticacion: traduce peticiones a casos de uso. */
export const AuthController = {
  /** POST /api/v1/auth/register - solo disponible mientras no exista ningun usuario. */
  async register(request: NextRequest) {
    const body = await parseJsonBody(request, registerSchema);

    const session = await getContainer().iam.registerFirstAdmin.execute({
      ...body,
      userAgent: userAgentOf(request),
    });

    return created(session);
  },

  /** POST /api/v1/auth/login */
  async login(request: NextRequest) {
    const body = await parseJsonBody(request, loginSchema);

    const session = await getContainer().iam.login.execute({
      ...body,
      userAgent: userAgentOf(request),
    });

    return ok(session);
  },

  /** POST /api/v1/auth/refresh - rota el refresh token. */
  async refresh(request: NextRequest) {
    const body = await parseJsonBody(request, refreshSchema);

    const session = await getContainer().iam.refreshSession.execute({
      refreshToken: body.refreshToken,
      userAgent: userAgentOf(request),
    });

    return ok(session);
  },

  /** POST /api/v1/auth/logout */
  async logout(request: NextRequest) {
    const body = await parseJsonBody(request, logoutSchema);
    const container = getContainer();

    const userId = body.allDevices ? (await requireUser(request)).id : null;

    await container.iam.logout.execute({
      refreshToken: body.refreshToken ?? null,
      userId,
      allDevices: body.allDevices ?? false,
    });

    return noContent();
  },

  /** GET /api/v1/auth/me */
  async me(request: NextRequest) {
    const user = await requireUser(request);

    return ok(toUserDto(user));
  },

  /** PATCH /api/v1/auth/me/password - cambio de contrasena propia. */
  async changeOwnPassword(request: NextRequest) {
    const user = await requireUser(request);
    const body = await parseJsonBody(request, changePasswordSchema);

    await getContainer().iam.changePassword.execute({
      userId: user.id.value,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
      requireCurrentPassword: true,
    });

    return noContent();
  },
};
