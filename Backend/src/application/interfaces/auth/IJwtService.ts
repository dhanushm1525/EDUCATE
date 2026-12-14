import { UserRole } from "../../../shared/enums/UserRole";

export interface AccessTokenPayload {
  userId: string;
  role: UserRole;
}

export interface VerifiedAccessTokenPayload
  extends AccessTokenPayload {
  exp: number;
}

export interface IJwtService {
  generateAccessToken(
    payload: AccessTokenPayload,
  ): string;

  generateRefreshToken(
    userId: string,
  ): string;

  verifyAccessToken(
    token: string,
  ): VerifiedAccessTokenPayload;

  verifyRefreshToken(
    token: string,
  ): {
    userId: string;
  };
}