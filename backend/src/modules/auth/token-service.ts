import { SignJWT, jwtVerify } from 'jose';

export interface TokenService {
  issue(userId: string): Promise<string>;
  verify(token: string): Promise<string>;
}

export const createTokenService = (
  secret: string,
  ttlSeconds: number,
): TokenService => {
  const key = new TextEncoder().encode(secret);

  return {
    issue: async (userId) =>
      new SignJWT({})
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(userId)
        .setIssuedAt()
        .setExpirationTime(`${ttlSeconds}s`)
        .sign(key),
    verify: async (token) => {
      const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
      if (!payload.sub) throw new Error('JWT sans identifiant utilisateur.');
      return payload.sub;
    },
  };
};
