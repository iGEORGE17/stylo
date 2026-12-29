import { newPasswordSchema, signUpSchema } from './schema';

const valid = { fullName: 'Tunde Adebayo', phone: '809 234 5678', email: 'tunde@example.com', password: 'correct-horse' };

const failing = (input: unknown) => {
  const result = signUpSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('signUpSchema', () => {
  it('accepts a complete sign-up', () => {
    expect(failing(valid)).toEqual([]);
  });

  it('requires each field', () => {
    expect(failing({ fullName: '', phone: '', email: '', password: '' })).toEqual([
      'fullName',
      'phone',
      'email',
      'password',
    ]);
  });

  it('rejects non-Nigerian numbers, invalid emails and short passwords', () => {
    expect(failing({ ...valid, phone: '+44 7700 900123' })).toEqual(['phone']);
    expect(failing({ ...valid, email: 'tunde@' })).toEqual(['email']);
    expect(failing({ ...valid, password: 'short' })).toEqual(['password']);
  });
});

describe('newPasswordSchema', () => {
  it('requires matching passwords', () => {
    expect(newPasswordSchema.safeParse({ password: 'long-enough', confirmPassword: 'long-enough' }).success).toBe(true);
    const mismatch = newPasswordSchema.safeParse({ password: 'long-enough', confirmPassword: 'different' });
    expect(mismatch.success ? [] : mismatch.error.issues.map((issue) => issue.path.join('.'))).toEqual(['confirmPassword']);
  });
});
