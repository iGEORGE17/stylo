const KOBO_PER_NAIRA = 100;

function groupThousands(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 300000 → "₦3,000" */
export function formatNaira(kobo: number): string {
  const naira = Math.floor(kobo / KOBO_PER_NAIRA);
  const remainder = kobo % KOBO_PER_NAIRA;
  const fraction = remainder === 0 ? '' : `.${String(remainder).padStart(2, '0')}`;
  return `₦${groupThousands(String(naira))}${fraction}`;
}

/** Whole-naira text from a form ("4,500") → kobo, or null when not a whole positive amount. */
export function parseNairaInput(input: string): number | null {
  const digits = input.replace(/[,\s]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  return Number(digits) * KOBO_PER_NAIRA;
}

/** kobo → "4,500" for editing in a form. */
export function formatNairaInput(kobo: number): string {
  return groupThousands(String(Math.round(kobo / KOBO_PER_NAIRA)));
}
