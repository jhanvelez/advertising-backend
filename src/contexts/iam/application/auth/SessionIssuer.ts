import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';

import { toUserDto } from '@/src/contexts/iam/application/dto/UserDto';
import type { SessionDto } from '@/src/contexts/iam/application/dto/SessionDto';
import type { RefreshTokenRepository } from '@/src/contexts/iam/domain/ports/RefreshTokenRepository';
import type { AccessTokenService, SecretGenerator } from '@/src/contexts/iam/domain/ports/TokenService';
import { RefreshToken, RefreshTokenId } from '@/src/contexts/iam/domain/session/RefreshToken';
import type { User } from '@/src/contexts/iam/domain/user/User';

/**
 * Servicio de aplicacion compartido por login, registro y refresh: emite el
 * access token y persiste el refresh token (solo su hash).
 */
export class SessionIssuer {
  constructor(
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly accessTokens: AccessTokenService,
    private readonly secrets: SecretGenerator,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
    private readonly refreshTtlDays: number,
  ) {}

  async issueFor(user: User, userAgent: string | null): Promise<SessionDto> {
    const now = this.clock.now();
    const access = await this.accessTokens.issue(user);

    const refreshSecret = this.secrets.generate(48);
    const refreshExpiresAt = new Date(now.getTime() + this.refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.refreshTokens.save(
      RefreshToken.issue({
        id: new RefreshTokenId(this.ids.generate()),
        userId: user.id,
        tokenHash: this.secrets.hash(refreshSecret),
        userAgent,
        expiresAt: refreshExpiresAt,
        now,
      }),
    );

    return {
      user: toUserDto(user),
      tokens: {
        accessToken: access.token,
        tokenType: 'Bearer',
        expiresIn: access.expiresInSeconds,
        expiresAt: access.expiresAt.toISOString(),
        refreshToken: refreshSecret,
        refreshTokenExpiresAt: refreshExpiresAt.toISOString(),
      },
    };
  }
}
