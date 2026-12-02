import { beforeEach, describe, expect, it } from 'vitest';
import { createAuthService } from './auth-service.js';
import { createTokenService } from './token-service.js';
import { InMemoryAuthStore, RecordingSmsProvider } from '../../../test-support/auth-test-doubles.js';

const OTP_PEPPER = 'test-only-otp-pepper-that-is-long-enough';
const JWT_SECRET = 'test-only-jwt-secret-that-is-long-enough';

describe('authentication service', () => {
  let now: Date;
  let store: InMemoryAuthStore;
  let smsProvider: RecordingSmsProvider;
  let authService: ReturnType<typeof createAuthService>;

  beforeEach(() => {
    now = new Date('2026-12-02T10:00:00.000Z');
    store = new InMemoryAuthStore();
    smsProvider = new RecordingSmsProvider();
    authService = createAuthService({
      store,
      smsProvider,
      tokenService: createTokenService(JWT_SECRET, 900),
      otpPepper: OTP_PEPPER,
      otpTtlSeconds: 300,
      maxAttempts: 5,
      lockDurationSeconds: 900,
      now: () => new Date(now),
    });
  });

  it('normalizes a local Cameroon number, sends one code, and creates a client account', async () => {
    const requestResult = await authService.requestOtp('6 50 00 00 00');
    const sentMessage = smsProvider.messages[0];

    expect(requestResult.message).toBe('Si le numéro est valide, un code a été envoyé.');
    expect(sentMessage?.telephone).toBe('+237650000000');
    expect(sentMessage?.code).toMatch(/^\d{6}$/);
    expect(store.challenges.get('+237650000000')?.codeHash).not.toBe(sentMessage?.code);

    const session = await authService.verifyOtp('+237 650 00 00 00', sentMessage!.code);

    expect(session.user.telephone).toBe('+237650000000');
    expect(session.user.roles).toEqual(['CLIENT']);
    expect(session.token).toBeTypeOf('string');
  });

  it('rejects an expired code', async () => {
    await authService.requestOtp('650000000');
    const sentMessage = smsProvider.messages[0]!;
    now = new Date(now.getTime() + 301_000);

    await expect(authService.verifyOtp(sentMessage.telephone, sentMessage.code)).rejects.toMatchObject({
      code: 'OTP_EXPIRED',
      statusCode: 400,
    });
  });

  it('locks the phone after five wrong codes and prevents a resend during the lock', async () => {
    await authService.requestOtp('650000000');

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await expect(authService.verifyOtp('650000000', '000000')).rejects.toMatchObject({
        code: 'OTP_INVALID',
      });
    }

    await expect(authService.verifyOtp('650000000', '000000')).rejects.toMatchObject({
      code: 'OTP_LOCKED',
      statusCode: 423,
    });
    await expect(authService.requestOtp('650000000')).rejects.toMatchObject({
      code: 'OTP_LOCKED',
      statusCode: 423,
    });
  });

  it('rejects a code after it has already been used', async () => {
    await authService.requestOtp('650000000');
    const sentMessage = smsProvider.messages[0]!;
    await authService.verifyOtp(sentMessage.telephone, sentMessage.code);

    await expect(authService.verifyOtp(sentMessage.telephone, sentMessage.code)).rejects.toMatchObject({
      code: 'OTP_INVALID',
    });
  });

  it('resets failed attempts after successful verification', async () => {
    await authService.requestOtp('650000000');
    const sentMessage = smsProvider.messages[0]!;
    await expect(authService.verifyOtp(sentMessage.telephone, '000000')).rejects.toMatchObject({
      code: 'OTP_INVALID',
    });
    await authService.verifyOtp(sentMessage.telephone, sentMessage.code);

    expect(store.challenges.get(sentMessage.telephone)?.failedAttempts).toBe(0);
  });

  it('rejects unsupported phone formats', async () => {
    await expect(authService.requestOtp('not-a-phone')).rejects.toMatchObject({
      code: 'INVALID_PHONE',
      statusCode: 400,
    });
  });
});
