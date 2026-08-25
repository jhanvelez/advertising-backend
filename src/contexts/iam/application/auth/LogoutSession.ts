import type { Clock } from '@/src/shared/domain/ports/Clock';

import type { RefreshTokenRepository } from '@/src/contexts/iam/domain/ports/RefreshTokenRepository';
import type { SecretGenerator } from '@/src/contexts/iam/domain/ports/TokenService';
import type { UserId } from '@/src/contexts/iam/domain/user/UserId';

export interface LogoutSessionInput {
  refreshToken?: string | null;
  /** Si viene, se cierran todas las sesiones del usuario. */
  userId?: UserId | null;
  allDevices?: boolean;
}

/** Cierre de sesion idempotente: nunca falla si el token ya no existe. */
export class LogoutSession {
  constructor(
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly secrets: SecretGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: LogoutSessionInput): Promise<void> {
    const now = this.clock.now();

    if (input.allDevices && input.userId) {
      await this.refreshTokens.revokeAllForUser(input.userId, now);
      return;
    }

    if (!input.refreshToken) return;

    const stored = await this.refreshTokens.findByHash(this.secrets.hash(input.refreshToken));
    if (!stored) return;

    stored.revoke(now);
    await this.refreshTokens.save(stored);
  }
}
