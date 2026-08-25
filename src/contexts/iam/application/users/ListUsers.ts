import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import { toUserDto, type UserDto } from '@/src/contexts/iam/application/dto/UserDto';
import type { UserRepository, UserSearchCriteria } from '@/src/contexts/iam/domain/ports/UserRepository';

export class ListUsers {
  constructor(private readonly users: UserRepository) {}

  async execute(criteria: UserSearchCriteria, page: PageRequest): Promise<Page<UserDto>> {
    const result = await this.users.search(criteria, page);

    return { ...result, items: result.items.map(toUserDto) };
  }
}
