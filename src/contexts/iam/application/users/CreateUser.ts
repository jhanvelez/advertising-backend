import { ConflictError } from '@/src/shared/domain/errors';
import type { Clock } from '@/src/shared/domain/ports/Clock';
import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';

import { toUserDto, type UserDto } from '@/src/contexts/iam/application/dto/UserDto';
import type { PasswordHasher } from '@/src/contexts/iam/domain/ports/PasswordHasher';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { Email } from '@/src/contexts/iam/domain/user/Email';
import { PlainPassword } from '@/src/contexts/iam/domain/user/Password';
import { User } from '@/src/contexts/iam/domain/user/User';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';
import { UserRole } from '@/src/contexts/iam/domain/user/UserRole';

export interface CreateUserInput {
  email: string;
  name: string;
  password: string;
  role?: string;
}

/** Alta de usuario del panel administrativo. */
export class CreateUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateUserInput): Promise<UserDto> {
    const email = new Email(input.email);

    if (await this.users.findByEmail(email)) {
      throw new ConflictError('Ya existe un usuario registrado con ese correo', 'EMAIL_ALREADY_REGISTERED', {
        email: email.value,
      });
    }

    const user = User.create({
      id: new UserId(this.ids.generate()),
      email,
      name: input.name,
      password: await this.hasher.hash(new PlainPassword(input.password)),
      role: new UserRole(input.role ?? 'VIEWER'),
      now: this.clock.now(),
    });

    await this.users.save(user);

    return toUserDto(user);
  }
}
