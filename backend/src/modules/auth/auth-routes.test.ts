import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app.js';
import { createAuthService } from './auth-service.js';
import { createAuthRouter } from './auth-router.js';
import { createTokenService } from './token-service.js';
import { InMemoryAuthStore, RecordingSmsProvider } from '../../../test-support/auth-test-doubles.js';

const JWT_SECRET = 'test-only-jwt-secret-that-is-long-enough';

describe('authentication HTTP routes', () => {
  let store: InMemoryAuthStore;
  let smsProvider: RecordingSmsProvider;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    store = new InMemoryAuthStore();
    smsProvider = new RecordingSmsProvider();
    const tokenService = createTokenService(JWT_SECRET, 900);
    const authService = createAuthService({
      store,
      smsProvider,
      tokenService,
      otpPepper: 'test-only-otp-pepper-that-is-long-enough',
      otpTtlSeconds: 300,
      maxAttempts: 5,
      lockDurationSeconds: 900,
    });

    app = createApp({
      isDatabaseConnected: () => true,
      apiRouter: createAuthRouter({ authService, store, tokenService }),
    });
  });

  it('does not return the OTP in the HTTP response', async () => {
    const response = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ telephone: '650000000' });

    expect(response.status).toBe(202);
    expect(response.body.message).toBe('Si le numéro est valide, un code a été envoyé.');
    expect(response.body.code).toBeUndefined();
    expect(smsProvider.messages).toHaveLength(1);
  });

  it('rejects object values in phone input instead of accepting NoSQL operators', async () => {
    const response = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ telephone: { $ne: '' } });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_REQUEST');
    expect(smsProvider.messages).toHaveLength(0);
  });

  it('limits repeated OTP requests from one address', async () => {
    const responses = [];
    for (let attempt = 0; attempt < 4; attempt += 1) {
      responses.push(
        await request(app)
          .post('/api/v1/auth/otp/request')
          .send({ telephone: '650000000' }),
      );
    }

    expect(responses.map((response) => response.status)).toEqual([202, 202, 202, 429]);
    expect(responses[3]?.body.error.code).toBe('OTP_RATE_LIMITED');
    expect(smsProvider.messages).toHaveLength(3);
  });

  it('requires a valid bearer token to read the current user', async () => {
    const response = await request(app).get('/api/v1/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('allows an authenticated client to read their profile but denies role administration', async () => {
    await request(app).post('/api/v1/auth/otp/request').send({ telephone: '650000000' });
    const code = smsProvider.messages[0]!.code;
    const login = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ telephone: '650000000', code });
    const token = login.body.token as string;

    const profile = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    const roleChange = await request(app)
      .patch(`/api/v1/users/${login.body.user.id}/roles`)
      .set('Authorization', `Bearer ${token}`)
      .send({ roles: ['LIVREUR'] });

    expect(profile.status).toBe(200);
    expect(profile.body.user.roles).toEqual(['CLIENT']);
    expect(roleChange.status).toBe(403);
    expect(roleChange.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an administrator to assign several roles to another account', async () => {
    const administrator = await store.seedUser({
      telephone: '+237690000001',
      roles: ['ADMINISTRATEUR'],
    });
    const target = await store.seedUser({
      telephone: '+237690000002',
      roles: ['CLIENT'],
    });
    await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ telephone: administrator.telephone });
    const code = smsProvider.messages[0]!.code;
    const login = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ telephone: administrator.telephone, code });

    const response = await request(app)
      .patch(`/api/v1/users/${target.id}/roles`)
      .set('Authorization', `Bearer ${login.body.token as string}`)
      .send({ roles: ['CLIENT', 'LIVREUR'] });

    expect(response.status).toBe(200);
    expect(response.body.user.roles).toEqual(['CLIENT', 'LIVREUR']);
  });
});
