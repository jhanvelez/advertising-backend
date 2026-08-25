import { ValidationError } from '@/src/shared/domain/errors';

export const USER_ROLES = ['ADMIN', 'MANAGER', 'VIEWER'] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

/**
 * Rol jerarquico:
 *   ADMIN   -> administra usuarios, pantallas y campanas.
 *   MANAGER -> administra pantallas y campanas.
 *   VIEWER  -> solo lectura.
 */
export class UserRole {
  private static readonly RANK: Record<UserRoleValue, number> = {
    VIEWER: 0,
    MANAGER: 1,
    ADMIN: 2,
  };

  readonly value: UserRoleValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as UserRoleValue;
    if (!USER_ROLES.includes(normalized)) {
      throw new ValidationError(`El rol debe ser uno de: ${USER_ROLES.join(', ')}`, { received: value });
    }
    this.value = normalized;
  }

  static admin(): UserRole {
    return new UserRole('ADMIN');
  }

  static viewer(): UserRole {
    return new UserRole('VIEWER');
  }

  /** True si este rol tiene al menos los privilegios del rol solicitado. */
  atLeast(role: UserRoleValue): boolean {
    return UserRole.RANK[this.value] >= UserRole.RANK[role];
  }

  isAdmin(): boolean {
    return this.value === 'ADMIN';
  }

  toString(): string {
    return this.value;
  }
}
