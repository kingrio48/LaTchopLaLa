import type { UserRole } from '@latshop/shared';
import type { AuthUser, OtpChallengeRecord } from './auth-types.js';

export interface AuthStore {
  findChallenge(telephone: string): Promise<OtpChallengeRecord | null>;
  issueChallenge(
    telephone: string,
    codeHash: string,
    expiresAt: Date,
    purgeAt: Date,
    now: Date,
  ): Promise<boolean>;
  incrementFailedAttempts(
    telephone: string,
    maxAttempts: number,
    lockedUntil: Date,
    purgeAt: Date,
  ): Promise<number>;
  consumeChallenge(
    telephone: string,
    codeHash: string,
    now: Date,
    purgeAt: Date,
  ): Promise<boolean>;
  findOrCreateUser(telephone: string): Promise<AuthUser>;
  findUserById(userId: string): Promise<AuthUser | null>;
  updateRoles(userId: string, roles: UserRole[]): Promise<AuthUser | null>;
}
