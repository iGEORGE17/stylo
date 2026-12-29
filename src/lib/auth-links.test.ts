import { parseAuthLink } from './auth-links';
import { toNationalInput } from './phone';

describe('parseAuthLink', () => {
  it('reads tokens from the fragment (implicit flow)', () => {
    expect(
      parseAuthLink('stylo://reset-password#access_token=abc.def&refresh_token=r1&type=recovery'),
    ).toEqual({ code: undefined, accessToken: 'abc.def', refreshToken: 'r1', error: undefined });
  });

  it('reads a code from the query (PKCE flow), including Expo Go URLs', () => {
    expect(parseAuthLink('exp://192.168.1.2:8081/--/auth/callback?code=xyz').code).toBe('xyz');
  });

  it('reports the error description from a rejected link', () => {
    const link = 'stylo://auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired';
    expect(parseAuthLink(link).error).toBe('Email link is invalid or has expired');
  });

  it('returns nothing for a plain deep link', () => {
    expect(parseAuthLink('stylo://reset-password')).toEqual({
      code: undefined,
      accessToken: undefined,
      refreshToken: undefined,
      error: undefined,
    });
  });
});

describe('toNationalInput', () => {
  it('formats a saved number for the +234 field', () => {
    expect(toNationalInput('+2348034567890')).toBe('803 456 7890');
  });
});
