import type { UserDto } from './UserDto';

export interface AuthTokensDto {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface SessionDto {
  user: UserDto;
  tokens: AuthTokensDto;
}
