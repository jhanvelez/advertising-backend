import type { User } from '@/src/contexts/iam/domain/user/User';
import type { UserRoleValue } from '@/src/contexts/iam/domain/user/UserRole';
import type { UserStatusValue } from '@/src/contexts/iam/domain/user/UserStatus';

/** Representacion publica de un usuario: nunca expone el hash de contrasena. */
export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: UserRoleValue;
  status: UserStatusValue;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export function toUserDto(user: User): UserDto {
  const primitives = user.toPrimitives();

  return {
    id: primitives.id,
    email: primitives.email,
    name: primitives.name,
    role: primitives.role,
    status: primitives.status,
    createdAt: primitives.createdAt.toISOString(),
    updatedAt: primitives.updatedAt.toISOString(),
    deletedAt: primitives.deletedAt ? primitives.deletedAt.toISOString() : null,
  };
}
