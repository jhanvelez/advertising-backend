import { buildPage, type Page, type PageRequest } from '@/src/shared/domain/primitives/Pagination';
import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

import type { UserRepository, UserSearchCriteria } from '@/src/contexts/iam/domain/ports/UserRepository';
import type { Email } from '@/src/contexts/iam/domain/user/Email';
import { User } from '@/src/contexts/iam/domain/user/User';
import type { UserId } from '@/src/contexts/iam/domain/user/UserId';
import type { UserRoleValue } from '@/src/contexts/iam/domain/user/UserRole';
import type { UserStatusValue } from '@/src/contexts/iam/domain/user/UserStatus';

interface UserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: UserRoleValue;
  status: UserStatusValue;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

const COLUMNS = 'id, email, name, password_hash, role, status, created_at, updated_at, deleted_at';

function toDomain(row: UserRow): User {
  return User.fromPrimitives({
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  });
}

export class PostgresUserRepository implements UserRepository {
  async save(user: User): Promise<void> {
    const data = user.toPrimitives();

    await query(
      `INSERT INTO users (${COLUMNS})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email,
         name = EXCLUDED.name,
         password_hash = EXCLUDED.password_hash,
         role = EXCLUDED.role,
         status = EXCLUDED.status,
         updated_at = EXCLUDED.updated_at,
         deleted_at = EXCLUDED.deleted_at`,
      [
        data.id,
        data.email,
        data.name,
        data.passwordHash,
        data.role,
        data.status,
        data.createdAt,
        data.updatedAt,
        data.deletedAt,
      ],
    );
  }

  async findById(id: UserId, options?: { includeDeleted?: boolean }): Promise<User | null> {
    const result = await query<UserRow>(
      `SELECT ${COLUMNS} FROM users
       WHERE id = $1 ${options?.includeDeleted ? '' : 'AND deleted_at IS NULL'}
       LIMIT 1`,
      [id.value],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async findByEmail(email: Email, options?: { includeDeleted?: boolean }): Promise<User | null> {
    const result = await query<UserRow>(
      `SELECT ${COLUMNS} FROM users
       WHERE email = $1 ${options?.includeDeleted ? '' : 'AND deleted_at IS NULL'}
       ORDER BY created_at DESC
       LIMIT 1`,
      [email.value],
    );

    return result.rows[0] ? toDomain(result.rows[0]) : null;
  }

  async search(criteria: UserSearchCriteria, page: PageRequest): Promise<Page<User>> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!criteria.includeDeleted) conditions.push('deleted_at IS NULL');

    if (criteria.search) {
      params.push(`%${criteria.search.trim()}%`);
      conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
    }
    if (criteria.role) {
      params.push(criteria.role);
      conditions.push(`role = $${params.length}`);
    }
    if (criteria.status) {
      params.push(criteria.status);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    params.push(page.limit, page.offset);
    const result = await query<UserRow & { total_count: string }>(
      `SELECT ${COLUMNS}, COUNT(*) OVER() AS total_count
       FROM users
       ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const total = result.rows[0] ? Number(result.rows[0].total_count) : 0;

    return buildPage(result.rows.map(toDomain), total, page);
  }

  async countAll(): Promise<number> {
    const result = await query<{ count: string }>('SELECT COUNT(*) AS count FROM users');
    return Number(result.rows[0]?.count ?? 0);
  }

  async countActiveAdmins(): Promise<number> {
    const result = await query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM users
       WHERE role = 'ADMIN' AND status = 'ACTIVE' AND deleted_at IS NULL`,
    );

    return Number(result.rows[0]?.count ?? 0);
  }
}
