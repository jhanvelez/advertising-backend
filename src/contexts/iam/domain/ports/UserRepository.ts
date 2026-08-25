import type { Page, PageRequest } from '@/src/shared/domain/primitives/Pagination';

import type { Email } from '../user/Email';
import type { User } from '../user/User';
import type { UserId } from '../user/UserId';
import type { UserRoleValue } from '../user/UserRole';
import type { UserStatusValue } from '../user/UserStatus';

export interface UserSearchCriteria {
  search?: string;
  role?: UserRoleValue;
  status?: UserStatusValue;
  includeDeleted?: boolean;
}

/** Puerto de persistencia del agregado User. */
export interface UserRepository {
  save(user: User): Promise<void>;
  findById(id: UserId, options?: { includeDeleted?: boolean }): Promise<User | null>;
  findByEmail(email: Email, options?: { includeDeleted?: boolean }): Promise<User | null>;
  search(criteria: UserSearchCriteria, page: PageRequest): Promise<Page<User>>;
  countAll(): Promise<number>;
  countActiveAdmins(): Promise<number>;
}
