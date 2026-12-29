import { z } from 'zod';

import { normalizeNigerianPhone } from '@/lib/phone';

const email = z
  .string()
  .trim()
  .min(1, { error: 'Enter your email.', abort: true })
  .pipe(z.email('Enter a valid email.'));

/** Supabase's default minimum is 6; 8 is the floor used here. bcrypt ignores anything past 72. */
const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.');

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
});

export type SignInForm = z.infer<typeof signInSchema>;

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80, 'Keep your name under 80 characters.'),
  phone: z
    .string()
    .trim()
    .min(1, { error: 'Enter your phone number.', abort: true })
    .refine((value) => normalizeNigerianPhone(value) !== null, 'Enter a valid Nigerian mobile number, e.g. 809 234 5678.'),
  email,
  password: newPassword,
});

export type SignUpForm = z.infer<typeof signUpSchema>;

export const forgotPasswordSchema = z.object({ email });

export type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export const newPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'The passwords do not match.',
    path: ['confirmPassword'],
  });

export type NewPasswordForm = z.infer<typeof newPasswordSchema>;
