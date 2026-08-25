import { BusinessRuleError, NotFoundError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';

import type { RefreshTokenRepository } from '@/src/contexts/iam/domain/ports/RefreshTokenRepository';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';

export interface DeleteUserInput {
  id: string;
  actorId: string;
}

/** Borrado logico del usuario; revoca sus sesiones para cerrarle el acceso. */
export class DeleteUser {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: DeleteUserInput): Promise<void> {
    if (input.id === input.actorId) {
      throw new BusinessRuleError('No puede eliminar su propia cuenta', 'CANNOT_DELETE_SELF');
    }

    const user = await this.users.findById(new UserId(input.id));
    if (!user) throw new NotFoundError('Usuario', input.id);

    if (user.role.isAdmin() && (await this.users.countActiveAdmins()) <= 1) {
      throw new BusinessRuleError(
        'No puede eliminar al ultimo administrador activo',
        'LAST_ADMIN_PROTECTED',
      );
    }

    const now = this.clock.now();
    user.softDelete(now);

    await this.users.save(user);
    await this.refreshTokens.revokeAllForUser(user.id, now);
  }
}
