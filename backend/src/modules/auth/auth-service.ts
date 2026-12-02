import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { ApiError } from '../../http/api-error.js';
import { logger } from '../../infrastructure/logging/logger.js';
import type { AuthSession } from './auth-types.js';
import type { AuthStore } from './auth-store.js';
import { normalizeCameroonPhone } from './phone-number.js';
import type { SmsProvider } from './sms-provider.js';
import type { TokenService } from './token-service.js';

export interface AuthServiceOptions {
  store: AuthStore;
  smsProvider: SmsProvider;
  tokenService: TokenService;
  otpPepper: string;
  otpTtlSeconds: number;
  maxAttempts: number;
  lockDurationSeconds: number;
  now?: () => Date;
}

export interface AuthService {
  requestOtp(telephone: string): Promise<{ message: string }>;
  verifyOtp(telephone: string, code: string): Promise<AuthSession>;
}

const OTP_DIGITS = 6;
const CONSUMED_CHALLENGE_RETENTION_SECONDS = 24 * 60 * 60;
const GENERIC_REQUEST_MESSAGE = 'Si le numéro est valide, un code a été envoyé.';

const createOtp = (): string =>
  randomInt(0, 10 ** OTP_DIGITS).toString().padStart(OTP_DIGITS, '0');

const hashOtp = (telephone: string, code: string, pepper: string): string =>
  createHmac('sha256', pepper).update(`${telephone}:${code}`).digest('hex');

const hashesMatch = (firstHash: string, secondHash: string): boolean => {
  const first = Buffer.from(firstHash, 'hex');
  const second = Buffer.from(secondHash, 'hex');
  return first.length === second.length && timingSafeEqual(first, second);
};

export const createAuthService = (options: AuthServiceOptions): AuthService => {
  const now = options.now ?? (() => new Date());

  const requestOtp = async (inputTelephone: string): Promise<{ message: string }> => {
    const telephone = normalizeCameroonPhone(inputTelephone);
    const currentTime = now();
    const existing = await options.store.findChallenge(telephone);

    if (existing?.lockedUntil && existing.lockedUntil > currentTime) {
      throw new ApiError(423, 'OTP_LOCKED', 'Trop de codes incorrects. Réessaie plus tard.');
    }

    const code = createOtp();
    const codeHash = hashOtp(telephone, code, options.otpPepper);
    const expiresAt = new Date(currentTime.getTime() + options.otpTtlSeconds * 1000);
    const purgeAt = new Date(expiresAt.getTime() + CONSUMED_CHALLENGE_RETENTION_SECONDS * 1000);
    const issued = await options.store.issueChallenge(
      telephone,
      codeHash,
      expiresAt,
      purgeAt,
      currentTime,
    );

    if (!issued) {
      throw new ApiError(423, 'OTP_LOCKED', 'Trop de codes incorrects. Réessaie plus tard.');
    }

    try {
      await options.smsProvider.sendOtp(telephone, code);
    } catch (error) {
      logger.error('Échec de l’envoi du code de connexion.', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      });
      throw new ApiError(503, 'SMS_UNAVAILABLE', 'Le service de code est momentanément indisponible.');
    }

    return { message: GENERIC_REQUEST_MESSAGE };
  };

  const verifyOtp = async (inputTelephone: string, code: string): Promise<AuthSession> => {
    const telephone = normalizeCameroonPhone(inputTelephone);
    if (!/^\d{6}$/.test(code)) {
      throw new ApiError(401, 'OTP_INVALID', 'Le code est invalide ou expiré.');
    }

    const currentTime = now();
    const challenge = await options.store.findChallenge(telephone);
    if (!challenge || challenge.consumedAt) {
      throw new ApiError(401, 'OTP_INVALID', 'Le code est invalide ou expiré.');
    }

    if (challenge.lockedUntil && challenge.lockedUntil > currentTime) {
      throw new ApiError(423, 'OTP_LOCKED', 'Trop de codes incorrects. Réessaie plus tard.');
    }

    if (challenge.expiresAt <= currentTime) {
      throw new ApiError(400, 'OTP_EXPIRED', 'Le code a expiré. Demande-en un nouveau.');
    }

    const codeHash = hashOtp(telephone, code, options.otpPepper);
    if (!hashesMatch(challenge.codeHash, codeHash)) {
      const lockedUntil = new Date(currentTime.getTime() + options.lockDurationSeconds * 1000);
      const attempts = await options.store.incrementFailedAttempts(
        telephone,
        options.maxAttempts,
        lockedUntil,
        lockedUntil,
      );

      if (attempts >= options.maxAttempts) {
        throw new ApiError(423, 'OTP_LOCKED', 'Trop de codes incorrects. Réessaie plus tard.');
      }

      throw new ApiError(401, 'OTP_INVALID', 'Le code est invalide ou expiré.');
    }

    const consumed = await options.store.consumeChallenge(
      telephone,
      codeHash,
      currentTime,
      new Date(currentTime.getTime() + CONSUMED_CHALLENGE_RETENTION_SECONDS * 1000),
    );
    if (!consumed) {
      throw new ApiError(401, 'OTP_INVALID', 'Le code est invalide ou expiré.');
    }

    const user = await options.store.findOrCreateUser(telephone);
    if (!user.actif) {
      throw new ApiError(403, 'ACCOUNT_SUSPENDED', 'Ce compte est désactivé.');
    }

    return { token: await options.tokenService.issue(user.id), user };
  };

  return { requestOtp, verifyOtp };
};
