import { UnauthorizedError } from '@/src/shared/domain/errors';

import type { AccessTokenService } from '@/src/contexts/iam/domain/ports/TokenService';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import type { User } from '@/src/contexts/iam/domain/user/User';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';

/**
 * Resuelve el usuario detras de un access token. Vuelve a consultar la base de
 * datos para que un usuario suspendido o eliminado pierda el acceso de
 * inmediato, sin esperar a que expire su token.
 */
export class AuthenticateAccessToken {
  constructor(
    private readonly accessTokens: AccessTokenService,
    private readonly users: UserRepository,
  ) {}

  async execute(token: string): Promise<User> {
    const claims = await this.accessTokens.verify(token);

    const user = await this.users.findById(new UserId(claims.userId));
    if (!user || !user.canAuthenticate()) {
      throw new UnauthorizedError('La sesion ya no es valida', 'SESSION_REVOKED');
    }

    return user;
  }
}
