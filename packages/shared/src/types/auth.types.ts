export interface ILoginRequest {
  email: string;
  password: string;
}

export interface IRegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  organisationName?: string;
}

export interface IRefreshTokenRequest {
  refreshToken: string;
}

export interface IForgotPasswordRequest {
  email: string;
}

export interface IResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface IVerifyEmailRequest {
  token: string;
}

export interface ITokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface IJwtPayload {
  sub: string; // userId
  email: string;
  organisationId?: string;
  isSuperAdmin: boolean;
  roles?: string[];
  permissions?: string[];
  sessionId?: string;
  iat?: number;
  exp?: number;
}

export interface IAuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  isSuperAdmin: boolean;
  isEmailVerified: boolean;
  activeOrganisationId?: string | null;
  roles: string[];
  permissions: string[];
}

export interface ILoginResponse {
  user: IAuthUser;
  tokens: ITokenPair;
  organisation?: {
    id: string;
    name: string;
    slug: string;
    role: string;
  } | null;
}
