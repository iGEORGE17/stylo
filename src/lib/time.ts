import type { DateKey, DayOfWeek, Minutes } from '@/types/domain';

/** The salon is in Lagos: West Africa Time (Africa/Lagos) is UTC+1 all year, with no daylight saving. */
const SALON_UTC_OFFSET_MINUTES = 60;
export const MINUTES_PER_DAY = 24 * 60;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface SalonNow {
  date: DateKey;
  minutes: Minutes;
}

const pad = (value: number) => String(value).padStart(2, '0');

function toUtcDate(key: DateKey): Date {
  const match = DATE_KEY_PATTERN.exec(key);
  if (!match) throw new Error(`Invalid date key: ${key}`);
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function fromUtcDate(date: Date): DateKey {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function isDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false;
  return fromUtcDate(toUtcDate(value)) === value;
}

/** The current date and time of day at the salon, independent of the device's time zone. */
export function salonNow(nowMs: number = Date.now()): SalonNow {
  const shifted = new Date(nowMs + SALON_UTC_OFFSET_MINUTES * 60_000);
  return {
    date: fromUtcDate(shifted),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = toUtcDate(key);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtcDate(date);
}

export function dateRange(from: DateKey, count: number): DateKey[] {
  return Array.from({ length: count }, (_, index) => addDays(from, index));
}

export function dayOfWeek(key: DateKey): DayOfWeek {
  return toUtcDate(key).getUTCDay() as DayOfWeek;
}

export function dayName(day: DayOfWeek): string {
  return DAY_NAMES[day];
}

/** "10:00 AM" */
export function formatTime(minutes: Minutes): string {
  const hours24 = Math.floor(minutes / 60) % 24;
  const period = hours24 < 12 ? 'AM' : 'PM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${pad(minutes % 60)} ${period}`;
}

/** "10:00" ↔ 600. Accepts "HH:MM" or "HH:MM:SS". */
export function timeStringToMinutes(value: string): Minutes {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTimeString(minutes: Minutes): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** "Wednesday, 6 January 2027" */
export function formatLongDate(key: DateKey): string {
  const date = toUtcDate(key);
  return `${DAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "Wednesday, 6 Jan" */
export function formatWeekdayDate(key: DateKey): string {
  const date = toUtcDate(key);
  return `${DAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()].slice(0, 3)}`;
}

/** "Thu, 7 Jan" */
export function formatShortDate(key: DateKey): string {
  const date = toUtcDate(key);
  return `${DAY_NAMES[date.getUTCDay()].slice(0, 3)}, ${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()].slice(0, 3)}`;
}

/**
 * When something happened, relative to now: "Just now", "5 min ago", "3 hrs ago", "Yesterday",
 * then the salon date ("Thu, 7 Jan").
 */
export function formatRelativeTime(isoTimestamp: string, nowMs: number = Date.now()): string {
  const thenMs = Date.parse(isoTimestamp);
  const minutes = Math.max(0, Math.floor((nowMs - thenMs) / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? '1 hr ago' : `${hours} hrs ago`;
  const then = salonNow(thenMs).date;
  if (then === addDays(salonNow(nowMs).date, -1)) return 'Yesterday';
  return formatShortDate(then);
}

/** "January 2027" */
export function formatMonthYear(key: DateKey): string {
  const date = toUtcDate(key);
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function dayParts(key: DateKey): { weekday: string; day: number } {
  const date = toUtcDate(key);
  return { weekday: DAY_NAMES[date.getUTCDay()].slice(0, 3), day: date.getUTCDate() };
}

/** Whether the time on the given date has already passed at the salon. */
export function isPast(date: DateKey, minutes: Minutes, now: SalonNow): boolean {
  return date < now.date || (date === now.date && minutes <= now.minutes);
}
