import { generateBookingReference, normalizeBookingReference } from './booking-reference';
import { formatDuration } from './duration';
import { formatNaira, parseNairaInput } from './money';
import { formatPhone, normalizeNigerianPhone } from './phone';
import { addDays, formatLongDate, formatRelativeTime, formatTime, formatWeekdayDate, salonNow } from './time';

describe('booking references', () => {
  it('generates prefixed references from random bytes', () => {
    const bytes = new Uint8Array([0, 31, 32, 255, 100, 7]);
    const reference = generateBookingReference(() => bytes);
    expect(reference).toMatch(/^ST-[A-HJ-NP-Z2-9]{6}$/);
    expect(reference).toBe('ST-A9A9EH');
  });

  it('produces different references for different randomness', () => {
    const first = generateBookingReference(() => new Uint8Array([1, 2, 3, 4, 5, 6]));
    const second = generateBookingReference(() => new Uint8Array([6, 5, 4, 3, 2, 1]));
    expect(first).not.toBe(second);
  });

  it.each([
    ['ST-7KQ4MX', 'ST-7KQ4MX'],
    ['st-7kq4mx', 'ST-7KQ4MX'],
    [' ST 7KQ4MX ', 'ST-7KQ4MX'],
    ['7KQ4MX', 'ST-7KQ4MX'],
    ['STABCD', 'ST-STABCD'],
  ])('normalises %p', (input, expected) => {
    expect(normalizeBookingReference(input)).toBe(expected);
  });

  it.each(['', 'ST-00124', 'ST-7KQ4M', 'ST-7KQ4MXY', 'ST-7KQ4M0'])('rejects %p', (input) => {
    expect(normalizeBookingReference(input)).toBeNull();
  });
});

describe('phone numbers', () => {
  it('normalises to E.164 and formats for display', () => {
    expect(normalizeNigerianPhone('0803 456 7890')).toBe('+2348034567890');
    expect(formatPhone('+2348034567890')).toBe('+234 803 456 7890');
  });
});

describe('money', () => {
  it('formats kobo as naira', () => {
    expect(formatNaira(300000)).toBe('₦3,000');
    expect(formatNaira(1250050)).toBe('₦12,500.50');
  });

  it('parses whole naira input', () => {
    expect(parseNairaInput('4,500')).toBe(450000);
    expect(parseNairaInput('4.5')).toBeNull();
    expect(parseNairaInput('')).toBeNull();
  });
});

describe('time', () => {
  it('formats times and dates like the designs', () => {
    expect(formatTime(600)).toBe('10:00 AM');
    expect(formatTime(780)).toBe('1:00 PM');
    expect(formatTime(0)).toBe('12:00 AM');
    expect(formatLongDate('2027-01-06')).toBe('Wednesday, 6 January 2027');
    expect(formatWeekdayDate('2027-01-06')).toBe('Wednesday, 6 Jan');
    expect(formatDuration(120)).toBe('2 hrs');
    expect(formatDuration(90)).toBe('90 mins');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('describes notification times relative to now', () => {
    const now = Date.UTC(2027, 0, 7, 12, 0);
    expect(formatRelativeTime(new Date(now - 20_000).toISOString(), now)).toBe('Just now');
    expect(formatRelativeTime(new Date(now - 5 * 60_000).toISOString(), now)).toBe('5 min ago');
    expect(formatRelativeTime(new Date(now - 60 * 60_000).toISOString(), now)).toBe('1 hr ago');
    expect(formatRelativeTime(new Date(now - 3 * 3_600_000).toISOString(), now)).toBe('3 hrs ago');
    expect(formatRelativeTime('2027-01-06T08:00:00Z', now)).toBe('Yesterday');
    expect(formatRelativeTime('2027-01-04T08:00:00Z', now)).toBe('Mon, 4 Jan');
  });

  it('reads the salon clock in West Africa Time regardless of device time zone', () => {
    // 23:30 UTC on 31 Dec is 00:30 on 1 Jan in Lagos.
    expect(salonNow(Date.UTC(2026, 11, 31, 23, 30))).toEqual({ date: '2027-01-01', minutes: 30 });
  });
});
