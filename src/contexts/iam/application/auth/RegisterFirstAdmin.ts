import { ForbiddenError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';

import type { SessionDto } from '@/src/contexts/iam/application/dto/SessionDto';
import type { PasswordHasher } from '@/src/contexts/iam/domain/ports/PasswordHasher';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { Email } from '@/src/contexts/iam/domain/user/Email';
import { PlainPassword } from '@/src/contexts/iam/domain/user/Password';
import { User } from '@/src/contexts/iam/domain/user/User';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';
import { UserRole } from '@/src/contexts/iam/domain/user/UserRole';

import type { SessionIssuer } from './SessionIssuer';

export interface RegisterFirstAdminInput {
  email: string;
  name: string;
  password: string;
  userAgent?: string | null;
}

/**
 * Registro publico de arranque: solo funciona mientras la instalacion no tenga
 * usuarios. A partir del primero, las altas se hacen con POST /api/v1/users.
 */
export class RegisterFirstAdmin {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionIssuer,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: RegisterFirstAdminInput): Promise<SessionDto> {
    if ((await this.users.countAll()) > 0) {
      throw new ForbiddenError(
        'El registro publico esta deshabilitado: ya existe al menos un usuario. Use POST /api/v1/users con un token de administrador.',
        'REGISTRATION_CLOSED',
      );
    }

    const user = User.create({
      id: new UserId(this.ids.generate()),
      email: new Email(input.email),
      name: input.name,
      password: await this.hasher.hash(new PlainPassword(input.password)),
      role: UserRole.admin(),
      now: this.clock.now(),
    });

    await this.users.save(user);

    return this.sessions.issueFor(user, input.userAgent ?? null);
  }
}
