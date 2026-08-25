import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

import type { RefreshTokenRepository } from '@/src/contexts/iam/domain/ports/RefreshTokenRepository';
import { RefreshToken } from '@/src/contexts/iam/domain/session/RefreshToken';
import type { UserId } from '@/src/contexts/iam/domain/user/UserId';

interface RefreshTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  user_agent: string | null;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
}

const COLUMNS = 'id, user_id, token_hash, user_agent, expires_at, revoked_at, created_at';

function toDomain(row: RefreshTokenRow): RefreshToken {
  return RefreshToken.fromPrimitives({
    id: row.id,
    userId: row.user_id,
    tokenHash: row.token_hash,
    userAgent: row.user_agent,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
  });
}

export class PostgresRefreshTokenRepository implements RefreshTokenRepository {
  async save(token: RefreshToken): Promise<void> {
    const data = token.toPrimitives();

    await query(
      `INSERT INTO refresh_tokens (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET revoked_at = EXCLUDED.revoked_at`,
      [
        data.id,
        data.userId,
        data.tokenHash,
        data.userAgent,
        data.expiresAt,
        data.revokedAt,
        data.createdAt,
      ],
    );
  }

  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    const result = await query<RefreshTokenRow>(
      `SELECT ${COLUMNS} FROM refresh_tokens WHERE token_hash = $1 LIMIT 1`,
      [tokenHash],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async revokeAllForUser(userId: UserId, revokedAt: Date): Promise<void> {
    await query(
      `UPDATE refresh_tokens SET revoked_at = $2 WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId.value, revokedAt],
    );
  }

  async deleteExpired(before: Date): Promise<number> {
    const result = await query(`DELETE FROM refresh_tokens WHERE expires_at < $1`, [before]);
    return result.rowCount ?? 0;
  }
}
