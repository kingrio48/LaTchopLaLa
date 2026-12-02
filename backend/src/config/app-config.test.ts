import { describe, expect, it } from 'vitest';
import { parseAppConfig } from './app-config.js';

const validEnvironment = {
  MONGODB_URI: 'mongodb+srv://example.mongodb.net/latshop',
  JWT_SECRET: 'test-only-jwt-secret-that-is-long-enough',
  OTP_PEPPER: 'test-only-otp-pepper-that-is-long-enough',
};

describe('parseAppConfig', () => {
  it('applies safe defaults when optional settings are absent', () => {
    const config = parseAppConfig(validEnvironment);

    expect(config.port).toBe(5000);
    expect(config.nodeEnv).toBe('development');
    expect(config.corsOrigins).toEqual(['http://localhost:5173']);
  });

  it('rejects a missing MongoDB URI', () => {
    expect(() => parseAppConfig({})).toThrow();
  });

  it('rejects an invalid port', () => {
    expect(() =>
      parseAppConfig({
        ...validEnvironment,
        PORT: '70000',
      }),
    ).toThrow();
  });

  it('rejects weak token and OTP secrets', () => {
    expect(() =>
      parseAppConfig({ ...validEnvironment, JWT_SECRET: 'short' }),
    ).toThrow();
  });
});
