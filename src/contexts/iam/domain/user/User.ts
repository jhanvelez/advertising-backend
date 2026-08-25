import { BusinessRuleError } from '@/src/shared/domain/errors';

import { Email } from './Email';
import { HashedPassword } from './Password';
import { UserId } from './UserId';
import { UserRole, type UserRoleValue } from './UserRole';
import { UserStatus, type UserStatusValue } from './UserStatus';

export interface UserPrimitives {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRoleValue;
  status: UserStatusValue;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/** Agregado raiz de identidad. Toda mutacion pasa por sus metodos. */
export class User {
  private constructor(
    readonly id: UserId,
    private _email: Email,
    private _name: string,
    private _password: HashedPassword,
    private _role: UserRole,
    private _status: UserStatus,
    readonly createdAt: Date,
    private _updatedAt: Date,
    private _deletedAt: Date | null,
  ) {}

  static create(params: {
    id: UserId;
    email: Email;
    name: string;
    password: HashedPassword;
    role: UserRole;
    now: Date;
  }): User {
    return new User(
      params.id,
      params.email,
      User.assertName(params.name),
      params.password,
      params.role,
      UserStatus.active(),
      params.now,
      params.now,
      null,
    );
  }

  /** Reconstruye el agregado desde la base de datos sin re-aplicar reglas de creacion. */
  static fromPrimitives(primitives: UserPrimitives): User {
    return new User(
      new UserId(primitives.id),
      new Email(primitives.email),
      primitives.name,
      new HashedPassword(primitives.passwordHash),
      new UserRole(primitives.role),
      new UserStatus(primitives.status),
      primitives.createdAt,
      primitives.updatedAt,
      primitives.deletedAt,
    );
  }

  private static assertName(name: string): string {
    const trimmed = (name ?? '').trim();
    if (trimmed.length < 2) {
      throw new BusinessRuleError('El nombre debe tener al menos 2 caracteres', 'INVALID_USER_NAME');
    }
    if (trimmed.length > 120) {
      throw new BusinessRuleError('El nombre no puede superar 120 caracteres', 'INVALID_USER_NAME');
    }
    return trimmed;
  }

  get email(): Email {
    return this._email;
  }

  get name(): string {
    return this._name;
  }

  get passwordHash(): HashedPassword {
    return this._password;
  }

  get role(): UserRole {
    return this._role;
  }

  get status(): UserStatus {
    return this._status;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get deletedAt(): Date | null {
    return this._deletedAt;
  }

  get isDeleted(): boolean {
    return this._deletedAt !== null;
  }

  /** Solo un usuario activo y no eliminado puede autenticarse. */
  canAuthenticate(): boolean {
    return !this.isDeleted && this._status.isActive();
  }

  rename(name: string, now: Date): void {
    this._name = User.assertName(name);
    this.touch(now);
  }

  changeEmail(email: Email, now: Date): void {
    this._email = email;
    this.touch(now);
  }

  changeRole(role: UserRole, now: Date): void {
    this._role = role;
    this.touch(now);
  }

  changePassword(password: HashedPassword, now: Date): void {
    this._password = password;
    this.touch(now);
  }

  changeStatus(status: UserStatus, now: Date): void {
    this._status = status;
    this.touch(now);
  }

  /** Borrado logico: conserva la trazabilidad de campanas creadas por el usuario. */
  softDelete(now: Date): void {
    if (this.isDeleted) {
      throw new BusinessRuleError('El usuario ya fue eliminado', 'USER_ALREADY_DELETED');
    }
    this._deletedAt = now;
    this.touch(now);
  }

  private touch(now: Date): void {
    this._updatedAt = now;
  }

  toPrimitives(): UserPrimitives {
    return {
      id: this.id.value,
      email: this._email.value,
      name: this._name,
      passwordHash: this._password.value,
      role: this._role.value,
      status: this._status.value,
      createdAt: this.createdAt,
      updatedAt: this._updatedAt,
      deletedAt: this._deletedAt,
    };
  }
}
