import { BusinessRuleError, ConflictError, NotFoundError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';

import { toUserDto, type UserDto } from '@/src/contexts/iam/application/dto/UserDto';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { Email } from '@/src/contexts/iam/domain/user/Email';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';
import { UserRole } from '@/src/contexts/iam/domain/user/UserRole';
import { UserStatus } from '@/src/contexts/iam/domain/user/UserStatus';

export interface UpdateUserInput {
  id: string;
  email?: string;
  name?: string;
  role?: string;
  status?: string;
}

export class UpdateUser {
  constructor(
    private readonly users: UserRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: UpdateUserInput): Promise<UserDto> {
    const user = await this.users.findById(new UserId(input.id));
    if (!user) throw new NotFoundError('Usuario', input.id);

    const now = this.clock.now();

    if (input.email !== undefined) {
      const email = new Email(input.email);
      if (!email.equals(user.email)) {
        const owner = await this.users.findByEmail(email);
        if (owner) {
          throw new ConflictError('Ese correo ya pertenece a otro usuario', 'EMAIL_ALREADY_REGISTERED');
        }
        user.changeEmail(email, now);
      }
    }

    if (input.name !== undefined) {
      user.rename(input.name, now);
    }

    if (input.role !== undefined) {
      const role = new UserRole(input.role);
      if (user.role.isAdmin() && !role.isAdmin()) {
        await this.assertNotLastAdmin('No puede quitar el rol ADMIN al ultimo administrador activo');
      }
      user.changeRole(role, now);
    }

    if (input.status !== undefined) {
      const status = new UserStatus(input.status);
      if (user.role.isAdmin() && !status.isActive()) {
        await this.assertNotLastAdmin('No puede suspender al ultimo administrador activo');
      }
      user.changeStatus(status, now);
    }

    await this.users.save(user);

    return toUserDto(user);
  }

  private async assertNotLastAdmin(message: string): Promise<void> {
    if ((await this.users.countActiveAdmins()) <= 1) {
      throw new BusinessRuleError(message, 'LAST_ADMIN_PROTECTED');
    }
  }
}
