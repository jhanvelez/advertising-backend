import { ValidationError } from '@/src/shared/domain/errors';

export const USER_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type UserStatusValue = (typeof USER_STATUSES)[number];

export class UserStatus {
  readonly value: UserStatusValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as UserStatusValue;
    if (!USER_STATUSES.includes(normalized)) {
      throw new ValidationError(`El estado debe ser uno de: ${USER_STATUSES.join(', ')}`, {
        received: value,
      });
    }
    this.value = normalized;
  }

  static active(): UserStatus {
    return new UserStatus('ACTIVE');
  }

  isActive(): boolean {
    return this.value === 'ACTIVE';
  }

  toString(): string {
    return this.value;
  }
}
