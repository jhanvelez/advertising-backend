import type { User } from '../user/User';
import type { UserRoleValue } from '../user/UserRole';

export interface AccessTokenClaims {
  userId: string;
  email: string;
  role: UserRoleValue;
  issuedAt: Date;
  expiresAt: Date;
}

export interface IssuedToken {
  token: string;
  expiresAt: Date;
  expiresInSeconds: number;
}

/** Puerto de emision/verificacion de access tokens (adaptador actual: JWT HS256). */
export interface AccessTokenService {
  issue(user: User): Promise<IssuedToken>;
  verify(token: string): Promise<AccessTokenClaims>;
}

/** Puerto de generacion de secretos opacos (refresh tokens, llaves de pantalla). */
export interface SecretGenerator {
  generate(byteLength?: number): string;
  hash(secret: string): string;
}
