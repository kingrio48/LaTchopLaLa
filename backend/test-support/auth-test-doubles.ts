import type { AuthStore, OtpChallengeRecord } from '../src/modules/auth/auth-store.js';
import type { AuthUser, UserRole } from '../src/modules/auth/auth-types.js';
import type { SmsProvider } from '../src/modules/auth/sms-provider.js';

export class RecordingSmsProvider implements SmsProvider {
  readonly messages: Array<{ telephone: string; code: string }> = [];

  async sendOtp(telephone: string, code: string): Promise<void> {
    this.messages.push({ telephone, code });
  }
}

export class InMemoryAuthStore implements AuthStore {
  readonly challenges = new Map<string, OtpChallengeRecord>();
  readonly users = new Map<string, AuthUser>();

  async findChallenge(telephone: string): Promise<OtpChallengeRecord | null> {
    return this.challenges.get(telephone) ?? null;
  }

  async issueChallenge(
    telephone: string,
    codeHash: string,
    expiresAt: Date,
    purgeAt: Date,
    now: Date,
  ): Promise<boolean> {
    const existing = this.challenges.get(telephone);
    if (existing?.lockedUntil && existing.lockedUntil > now) return false;

    const isUnlocked = existing?.lockedUntil && existing.lockedUntil <= now;
    this.challenges.set(telephone, {
      telephone,
      codeHash,
      expiresAt,
      failedAttempts: isUnlocked ? 0 : (existing?.failedAttempts ?? 0),
      lockedUntil: null,
      consumedAt: null,
      purgeAt,
    });
    return true;
  }

  async incrementFailedAttempts(
    telephone: string,
    maxAttempts: number,
    lockedUntil: Date,
    purgeAt: Date,
  ): Promise<number> {
    const challenge = this.challenges.get(telephone);
    if (!challenge) return 0;

    challenge.failedAttempts += 1;
    if (challenge.failedAttempts >= maxAttempts) {
      challenge.lockedUntil = lockedUntil;
      challenge.purgeAt = purgeAt;
    }
    return challenge.failedAttempts;
  }

  async consumeChallenge(
    telephone: string,
    codeHash: string,
    now: Date,
    purgeAt: Date,
  ): Promise<boolean> {
    const challenge = this.challenges.get(telephone);
    if (
      !challenge ||
      challenge.codeHash !== codeHash ||
      challenge.expiresAt <= now ||
      challenge.consumedAt ||
      (challenge.lockedUntil && challenge.lockedUntil > now)
    ) {
      return false;
    }

    challenge.consumedAt = now;
    challenge.purgeAt = purgeAt;
    challenge.failedAttempts = 0;
    challenge.lockedUntil = null;
    return true;
  }

  async findOrCreateUser(telephone: string): Promise<AuthUser> {
    const existing = [...this.users.values()].find((user) => user.telephone === telephone);
    if (existing) return existing;

    return this.seedUser({ telephone, roles: ['CLIENT'] });
  }

  async findUserById(userId: string): Promise<AuthUser | null> {
    return this.users.get(userId) ?? null;
  }

  async updateRoles(userId: string, roles: UserRole[]): Promise<AuthUser | null> {
    const user = this.users.get(userId);
    if (!user) return null;
    user.roles = roles;
    return user;
  }

  async seedUser(input: { telephone: string; roles: UserRole[] }): Promise<AuthUser> {
    const user: AuthUser = {
      id: String(this.users.size + 1),
      telephone: input.telephone,
      roles: [...input.roles],
      actif: true,
      dateCreation: new Date('2026-12-02T00:00:00.000Z'),
    };
    this.users.set(user.id, user);
    return user;
  }
}
