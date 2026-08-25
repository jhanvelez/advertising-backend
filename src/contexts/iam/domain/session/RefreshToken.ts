import { UniqueId } from '@/src/shared/domain/value-objects/UniqueId';

import { UserId } from '../user/UserId';

export class RefreshTokenId extends UniqueId {
  constructor(value: string) {
    super(value, 'El id de refresh token');
  }
}

export interface RefreshTokenPrimitives {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

/**
 * Sesion de larga duracion. Se guarda unicamente el hash del token: si la base
 * de datos se filtra, los refresh tokens emitidos siguen siendo inservibles.
 */
export class RefreshToken {
  private constructor(
    readonly id: RefreshTokenId,
    readonly userId: UserId,
    readonly tokenHash: string,
    readonly userAgent: string | null,
    readonly expiresAt: Date,
    private _revokedAt: Date | null,
    readonly createdAt: Date,
  ) {}

  static issue(params: {
    id: RefreshTokenId;
    userId: UserId;
    tokenHash: string;
    userAgent: string | null;
    expiresAt: Date;
    now: Date;
  }): RefreshToken {
    return new RefreshToken(
      params.id,
      params.userId,
      params.tokenHash,
      params.userAgent,
      params.expiresAt,
      null,
      params.now,
    );
  }

  static fromPrimitives(primitives: RefreshTokenPrimitives): RefreshToken {
    return new RefreshToken(
      new RefreshTokenId(primitives.id),
      new UserId(primitives.userId),
      primitives.tokenHash,
      primitives.userAgent,
      primitives.expiresAt,
      primitives.revokedAt,
      primitives.createdAt,
    );
  }

  get revokedAt(): Date | null {
    return this._revokedAt;
  }

  isUsableAt(now: Date): boolean {
    return this._revokedAt === null && this.expiresAt.getTime() > now.getTime();
  }

  revoke(now: Date): void {
    if (this._revokedAt === null) {
      this._revokedAt = now;
    }
  }

  toPrimitives(): RefreshTokenPrimitives {
    return {
      id: this.id.value,
      userId: this.userId.value,
      tokenHash: this.tokenHash,
      userAgent: this.userAgent,
      expiresAt: this.expiresAt,
      revokedAt: this._revokedAt,
      createdAt: this.createdAt,
    };
  }
}
