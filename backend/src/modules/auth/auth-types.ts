import type { UserRole } from '@latshop/shared';

export interface AuthUser {
  id: string;
  telephone: string;
  nom?: string;
  roles: UserRole[];
  actif: boolean;
  dateCreation: Date;
}

export interface OtpChallengeRecord {
  telephone: string;
  codeHash: string;
  expiresAt: Date;
  failedAttempts: number;
  lockedUntil: Date | null;
  consumedAt: Date | null;
  purgeAt: Date;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface AuthenticatedRequestData {
  userId: string;
  telephone: string;
  roles: UserRole[];
}
