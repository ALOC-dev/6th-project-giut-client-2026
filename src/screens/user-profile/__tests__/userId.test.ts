import { parseUserId } from '../userId';

describe('parseUserId', () => {
  it('turns a number in the address into a user id', () => {
    expect(parseUserId('12')).toBe(12);
    expect(parseUserId(['7', '8'])).toBe(7);
  });

  it('returns undefined when the address has no valid user id', () => {
    expect(parseUserId(undefined)).toBeUndefined();
    expect(parseUserId('')).toBeUndefined();
    expect(parseUserId('abc')).toBeUndefined();
    expect(parseUserId('0')).toBeUndefined();
    expect(parseUserId('-3')).toBeUndefined();
    expect(parseUserId('1.5')).toBeUndefined();
  });
});
