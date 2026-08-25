import { UnauthorizedError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';

import type { SessionDto } from '@/src/contexts/iam/application/dto/SessionDto';
import type { RefreshTokenRepository } from '@/src/contexts/iam/domain/ports/RefreshTokenRepository';
import type { SecretGenerator } from '@/src/contexts/iam/domain/ports/TokenService';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';

import type { SessionIssuer } from './SessionIssuer';

export interface RefreshSessionInput {
  refreshToken: string;
  userAgent?: string | null;
}

/**
 * Rotacion de refresh token: el token presentado se revoca y se emite uno
 * nuevo, de modo que un token robado solo sirve hasta el siguiente refresh.
 */
export class RefreshSession {
  constructor(
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly users: UserRepository,
    private readonly secrets: SecretGenerator,
    private readonly sessions: SessionIssuer,
    private readonly clock: Clock,
  ) {}

  async execute(input: RefreshSessionInput): Promise<SessionDto> {
    const invalid = new UnauthorizedError('El refresh token no es valido o expiro', 'INVALID_REFRESH_TOKEN');

    if (!input.refreshToken) throw invalid;

    const stored = await this.refreshTokens.findByHash(this.secrets.hash(input.refreshToken));
    if (!stored) throw invalid;

    const now = this.clock.now();
    if (!stored.isUsableAt(now)) throw invalid;

    const user = await this.users.findById(stored.userId);
    if (!user || !user.canAuthenticate()) throw invalid;

    stored.revoke(now);
    await this.refreshTokens.save(stored);

    return this.sessions.issueFor(user, input.userAgent ?? stored.userAgent);
  }
}
