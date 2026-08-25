import { NotFoundError } from '@/src/shared/domain/errors';

import { toUserDto, type UserDto } from '@/src/contexts/iam/application/dto/UserDto';
import type { UserRepository } from '@/src/contexts/iam/domain/ports/UserRepository';
import { UserId } from '@/src/contexts/iam/domain/user/UserId';

export class FindUser {
  constructor(private readonly users: UserRepository) {}

  async execute(id: string): Promise<UserDto> {
    const user = await this.users.findById(new UserId(id));
    if (!user) throw new NotFoundError('Usuario', id);

    return toUserDto(user);
  }
}
