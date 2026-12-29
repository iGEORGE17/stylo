/** Unambiguous characters (no 0/O, 1/I). 32 symbols, so `byte % 32` has no bias. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const PREFIX = 'ST-';
const REFERENCE_PATTERN = /^ST-[A-HJ-NP-Z2-9]{6}$/;

/** Random, non-sequential reference such as "ST-7KQ4MX" (32^6 ≈ 1.07 billion combinations). */
export function generateBookingReference(randomBytes: (length: number) => Uint8Array): string {
  const bytes = randomBytes(CODE_LENGTH);
  let code = '';
  for (const byte of bytes) code += ALPHABET[byte % ALPHABET.length];
  return `${PREFIX}${code}`;
}

/** Tidies user input ("st 7kq4mx", "7KQ4MX") into "ST-7KQ4MX", or null when it cannot be a reference. */
export function normalizeBookingReference(input: string): string | null {
  const compact = input.toUpperCase().replace(/[\s-]/g, '');
  const hasPrefix = compact.length === CODE_LENGTH + 2 && compact.startsWith('ST');
  const code = hasPrefix ? compact.slice(2) : compact;
  const reference = `${PREFIX}${code}`;
  return REFERENCE_PATTERN.test(reference) ? reference : null;
}
