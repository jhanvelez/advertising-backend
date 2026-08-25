import { UnauthorizedError } from '@/src/shared/domain/errors';

import type { SessionDto } from '@/src/contexts/iam/application/dto/SessionDto';
import type { PasswordHasher } from '@/src/contexts/iam/domain/ports/PasswordHasher';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { Email } from '@/src/contexts/iam/domain/user/Email';

import type { SessionIssuer } from './SessionIssuer';

export interface LoginUserInput {
  email: string;
  password: string;
  userAgent?: string | null;
}

export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly sessions: SessionIssuer,
  ) {}

  async execute(input: LoginUserInput): Promise<SessionDto> {
    const invalidCredentials = new UnauthorizedError(
      'Correo o contrasena incorrectos',
      'INVALID_CREDENTIALS',
    );

    let email: Email;
    try {
      email = new Email(input.email);
    } catch {
      // Un correo mal formado no debe distinguirse de uno inexistente.
      throw invalidCredentials;
    }

    const user = await this.users.findByEmail(email);
    if (!user) throw invalidCredentials;

    const matches = await this.hasher.verify(input.password ?? '', user.passwordHash);
    if (!matches) throw invalidCredentials;

    if (!user.canAuthenticate()) {
      throw new UnauthorizedError('La cuenta esta suspendida', 'ACCOUNT_SUSPENDED');
    }

    return this.sessions.issueFor(user, input.userAgent ?? null);
  }
}
