import { SignJWT, jwtVerify, errors as joseErrors } from 'jose';

import { UnauthorizedError } from '@/src/shared/domain/errors';
import type { AppConfig } from '@/src/shared/infrastructure/config/env';

import type {
  AccessTokenClaims,
  AccessTokenService,
  IssuedToken,
} from '@/src/contexts/iam/domain/ports/TokenService';
import type { User } from '@/src/contexts/iam/domain/user/User';
import { USER_ROLES, type UserRoleValue } from '@/src/contexts/iam/domain/user/UserRole';

/** Adaptador de access tokens con JWT firmado en HS256. */
export class JwtAccessTokenService implements AccessTokenService {
  private readonly secret: Uint8Array;

  constructor(private readonly config: AppConfig) {
    this.secret = new TextEncoder().encode(config.JWT_SECRET);
  }

  async issue(user: User): Promise<IssuedToken> {
    const expiresInSeconds = this.config.ACCESS_TOKEN_TTL_MINUTES * 60;
    const issuedAt = Math.floor(Date.now() / 1000);
    const expiresAtSeconds = issuedAt + expiresInSeconds;

    const token = await new SignJWT({
      email: user.email.value,
      role: user.role.value,
      name: user.name,
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(user.id.value)
      .setIssuer(this.config.JWT_ISSUER)
      .setAudience(this.config.JWT_AUDIENCE)
      .setIssuedAt(issuedAt)
      .setExpirationTime(expiresAtSeconds)
      .sign(this.secret);

    return {
      token,
      expiresAt: new Date(expiresAtSeconds * 1000),
      expiresInSeconds,
    };
  }

  async verify(token: string): Promise<AccessTokenClaims> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        issuer: this.config.JWT_ISSUER,
        audience: this.config.JWT_AUDIENCE,
        algorithms: ['HS256'],
      });

      const role = String(payload.role ?? '') as UserRoleValue;
      if (!payload.sub || !USER_ROLES.includes(role)) {
        throw new UnauthorizedError('El token no contiene los datos esperados', 'INVALID_TOKEN');
      }

      return {
        userId: payload.sub,
        email: String(payload.email ?? ''),
        role,
        issuedAt: new Date((payload.iat ?? 0) * 1000),
        expiresAt: new Date((payload.exp ?? 0) * 1000),
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) throw error;

      if (error instanceof joseErrors.JWTExpired) {
        throw new UnauthorizedError('El access token expiro', 'TOKEN_EXPIRED');
      }

      throw new UnauthorizedError('El access token no es valido', 'INVALID_TOKEN');
    }
  }
}
