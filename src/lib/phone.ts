/** Nigerian mobile numbers: 10 national digits starting 70x, 71x, 80x, 81x, 90x or 91x. */
const NATIONAL_NUMBER = /^[789][01]\d{8}$/;

/**
 * Accepts "803 456 7890", "08034567890", "+234 803 456 7890" or "2348034567890".
 * Returns E.164 ("+2348034567890") or null when the number is not a valid Nigerian mobile.
 */
export function normalizeNigerianPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  let national = digits;
  if (digits.startsWith('234')) national = digits.slice(3);
  else if (digits.startsWith('0')) national = digits.slice(1);
  return NATIONAL_NUMBER.test(national) ? `+234${national}` : null;
}

/** "+2348034567890" → "+234 803 456 7890" */
export function formatPhone(e164: string): string {
  const national = e164.replace(/^\+234/, '');
  return `+234 ${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`;
}

/** "+2348034567890" → "803 456 7890", the format the +234 phone fields expect. */
export function toNationalInput(e164: string): string {
  return formatPhone(e164).replace(/^\+234 /, '');
}

export function telUrl(e164: string): string {
  return `tel:${e164}`;
}

export function whatsAppUrl(e164: string): string {
  return `https://wa.me/${e164.replace('+', '')}`;
}
