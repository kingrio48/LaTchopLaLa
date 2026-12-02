import { describe, expect, it } from 'vitest';
import { UtilisateurModel } from './utilisateur-model.js';
import { OtpChallengeModel } from './otp-challenge-model.js';

describe('Utilisateur model', () => {
  it('stores the diagram identifier as a BSON-compatible long and defaults to the client role', async () => {
    const user = new UtilisateurModel({
      _id: 873n,
      telephone: '+237650000000',
    });

    await expect(user.validate()).resolves.toBeUndefined();
    expect(user._id).toBe(873n);
    expect(user.roles).toEqual(['CLIENT']);
    expect(user.actif).toBe(true);
  });

  it('rejects roles outside the class diagram enum', async () => {
    const user = new UtilisateurModel({
      _id: 874n,
      telephone: '+237650000001',
      roles: ['SUPPORT'],
    });

    await expect(user.validate()).rejects.toMatchObject({ name: 'ValidationError' });
  });
});

describe('OTP challenge cleanup', () => {
  it('uses a TTL index only on the explicit purge date', () => {
    const purgeIndex = OtpChallengeModel.schema.indexes().find(([keys]) => 'purgeAt' in keys);
    const expiryIndex = OtpChallengeModel.schema.indexes().find(([keys]) => 'expiresAt' in keys);

    expect(purgeIndex?.[1].expireAfterSeconds).toBe(0);
    expect(expiryIndex).toBeUndefined();
  });
});
