export type AppErrorCode =
  | 'SLOT_UNAVAILABLE'
  | 'NOT_FOUND'
  | 'INVALID_TRANSITION'
  | 'NOT_CANCELLABLE'
  | 'INVALID_CREDENTIALS'
  | 'NOT_ADMIN'
  | 'NOT_SIGNED_IN'
  | 'EMAIL_IN_USE'
  | 'EMAIL_NOT_CONFIRMED'
  | 'WEAK_PASSWORD'
  | 'SAME_PASSWORD'
  | 'AUTH_LINK_INVALID'
  | 'SOCIAL_SIGN_IN_FAILED'
  | 'SERVICE_IN_USE'
  | 'VALIDATION'
  | 'NETWORK'
  | 'UNKNOWN';

const DEFAULT_MESSAGES: Record<AppErrorCode, string> = {
  SLOT_UNAVAILABLE: 'That time was just taken. Please pick another time.',
  NOT_FOUND: 'We could not find that.',
  INVALID_TRANSITION: 'This appointment can no longer be changed that way.',
  NOT_CANCELLABLE: 'This appointment can no longer be cancelled.',
  INVALID_CREDENTIALS: 'Incorrect email or password.',
  NOT_ADMIN: 'This account does not have salon admin access.',
  NOT_SIGNED_IN: 'Sign in to book an appointment.',
  EMAIL_IN_USE: 'An account with this email already exists. Sign in instead.',
  EMAIL_NOT_CONFIRMED: 'Confirm your email first: open the link we sent you, then sign in.',
  WEAK_PASSWORD: 'Choose a stronger password of at least 8 characters.',
  SAME_PASSWORD: 'Choose a password you have not used before.',
  AUTH_LINK_INVALID: 'This link has expired or was already used. Request a new one.',
  SOCIAL_SIGN_IN_FAILED: 'Could not sign you in with that account. Please try again.',
  SERVICE_IN_USE: 'This service has appointments. Deactivate it instead of deleting it.',
  VALIDATION: 'Please check the details and try again.',
  NETWORK: 'Could not reach the server. Check your connection and try again.',
  UNKNOWN: 'Something went wrong. Please try again.',
};

/** An error whose message is safe to show to the user. */
export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string = DEFAULT_MESSAGES[code]) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

export function isAppError(error: unknown, code?: AppErrorCode): error is AppError {
  return error instanceof AppError && (code === undefined || error.code === code);
}

export function getErrorMessage(error: unknown): string {
  return error instanceof AppError ? error.message : DEFAULT_MESSAGES.UNKNOWN;
}
