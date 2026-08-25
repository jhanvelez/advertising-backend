import type { UserId } from '../user/UserId';
import type { RefreshToken } from '../session/RefreshToken';

export interface RefreshTokenRepository {
  save(token: RefreshToken): Promise<void>;
  findByHash(tokenHash: string): Promise<RefreshToken | null>;
  revokeAllForUser(userId: UserId, revokedAt: Date): Promise<void>;
  deleteExpired(before: Date): Promise<number>;
}
