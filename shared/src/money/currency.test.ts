import { describe, expect, it } from 'vitest';
import { formatFcfa, roundFcfaDown } from './currency.js';

describe('roundFcfaDown', () => {
  it('rounds fractional amounts down to the next whole FCFA', () => {
    expect(roundFcfaDown(1250.99)).toBe(1250);
  });

  it('keeps whole FCFA amounts unchanged', () => {
    expect(roundFcfaDown(1250)).toBe(1250);
  });

  it('formats a whole FCFA amount using the Cameroon French locale', () => {
    expect(formatFcfa(1250.99)).toContain('1');
    expect(formatFcfa(1250.99)).toContain('250');
    expect(formatFcfa(1250.99)).toContain('FCFA');
  });

  it('rejects negative and non-finite amounts', () => {
    expect(() => roundFcfaDown(-1)).toThrow();
    expect(() => roundFcfaDown(Number.NaN)).toThrow();
    expect(() => roundFcfaDown(Number.POSITIVE_INFINITY)).toThrow();
  });
});
