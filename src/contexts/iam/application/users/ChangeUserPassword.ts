import { NotFoundError, UnauthorizedError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';

import type { PasswordHasher } from '@/src/contexts/iam/domain/ports/PasswordHasher';
import type { RefreshTokenRepository } from '@/src/contexts/iam/domain/ports/RefreshTokenRepository';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { PlainPassword } from '@/src/contexts/iam/domain/user/Password';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';

export interface ChangeUserPasswordInput {
  userId: string;
  newPassword: string;
  /** Obligatoria cuando el usuario cambia su propia contrasena. */
  currentPassword?: string;
  requireCurrentPassword: boolean;
}

/**
 * Cambia la contrasena y revoca todas las sesiones activas: cualquier refresh
 * token emitido antes del cambio deja de servir.
 */
export class ChangeUserPassword {
  constructor(
    private readonly users: UserRepository,
    private readonly refreshTokens: RefreshTokenRepository,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  async execute(input: ChangeUserPasswordInput): Promise<void> {
    const user = await this.users.findById(new UserId(input.userId));
    if (!user) throw new NotFoundError('Usuario', input.userId);

    if (input.requireCurrentPassword) {
      const matches = await this.hasher.verify(input.currentPassword ?? '', user.passwordHash);
      if (!matches) {
        throw new UnauthorizedError('La contrasena actual no es correcta', 'INVALID_CURRENT_PASSWORD');
      }
    }

    const now = this.clock.now();
    user.changePassword(await this.hasher.hash(new PlainPassword(input.newPassword)), now);

    await this.users.save(user);
    await this.refreshTokens.revokeAllForUser(user.id, now);
  }
}
