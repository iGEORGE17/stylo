import { dayOfWeek, isPast, type SalonNow } from '@/lib/time';
import type { BusyInterval, DateKey, Minutes, WorkingDay } from '@/types/domain';

const SLOT_INTERVAL_MINUTES = 30;

export interface TimeSlot {
  startMinutes: Minutes;
  endMinutes: Minutes;
  available: boolean;
}

export type SlotRejection = 'past' | 'closed' | 'outside-hours' | 'unavailable';

/** Half-open intervals: 10:00–10:30 and 10:30–11:00 do not overlap. */
export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function getWorkingDay(date: DateKey, workingDays: WorkingDay[]): WorkingDay | undefined {
  const day = dayOfWeek(date);
  return workingDays.find((workingDay) => workingDay.dayOfWeek === day);
}

/** Closed by the weekly schedule or blocked for every opening minute. */
export function isDayClosed(date: DateKey, workingDays: WorkingDay[], busy: BusyInterval[]): boolean {
  const day = getWorkingDay(date, workingDays);
  if (!day?.isOpen) return true;
  return busy.some(
    (interval) =>
      interval.date === date &&
      interval.startMinutes <= day.openMinutes &&
      interval.endMinutes >= day.closeMinutes,
  );
}

interface SlotCheck {
  date: DateKey;
  startMinutes: Minutes;
  durationMinutes: number;
  workingDays: WorkingDay[];
  busy: BusyInterval[];
  now: SalonNow;
}

/** Why a requested slot cannot be booked, or null when it can. Used for display and for re-validation on submit. */
export function checkSlot({
  date,
  startMinutes,
  durationMinutes,
  workingDays,
  busy,
  now,
}: SlotCheck): SlotRejection | null {
  const endMinutes = startMinutes + durationMinutes;
  const day = getWorkingDay(date, workingDays);
  if (isPast(date, startMinutes, now)) return 'past';
  if (!day?.isOpen) return 'closed';
  if (startMinutes < day.openMinutes || endMinutes > day.closeMinutes) return 'outside-hours';
  const conflict = busy.some(
    (interval) =>
      interval.date === date &&
      rangesOverlap(startMinutes, endMinutes, interval.startMinutes, interval.endMinutes),
  );
  return conflict ? 'unavailable' : null;
}

interface SlotGrid {
  date: DateKey;
  durationMinutes: number;
  workingDays: WorkingDay[];
  busy: BusyInterval[];
  now: SalonNow;
  intervalMinutes?: number;
}

/**
 * Start times on a fixed grid within opening hours. Past times and times whose service would run past
 * closing are left out; times that clash with a booking or blocked period are returned as unavailable.
 */
export function generateTimeSlots({
  date,
  durationMinutes,
  workingDays,
  busy,
  now,
  intervalMinutes = SLOT_INTERVAL_MINUTES,
}: SlotGrid): TimeSlot[] {
  const day = getWorkingDay(date, workingDays);
  if (!day?.isOpen || durationMinutes <= 0) return [];

  const slots: TimeSlot[] = [];
  for (
    let start = day.openMinutes;
    start + durationMinutes <= day.closeMinutes;
    start += intervalMinutes
  ) {
    const rejection = checkSlot({ date, startMinutes: start, durationMinutes, workingDays, busy, now });
    if (rejection === 'past') continue;
    slots.push({
      startMinutes: start,
      endMinutes: start + durationMinutes,
      available: rejection === null,
    });
  }
  return slots;
}

export type DayPeriod = 'Morning' | 'Afternoon' | 'Evening';

const NOON = 12 * 60;
const EVENING = 17 * 60;

export function groupSlotsByPeriod(slots: TimeSlot[]): { period: DayPeriod; slots: TimeSlot[] }[] {
  const periodOf = (start: number): DayPeriod =>
    start < NOON ? 'Morning' : start < EVENING ? 'Afternoon' : 'Evening';
  const groups: { period: DayPeriod; slots: TimeSlot[] }[] = [];
  for (const slot of slots) {
    const period = periodOf(slot.startMinutes);
    const group = groups.find((candidate) => candidate.period === period);
    if (group) group.slots.push(slot);
    else groups.push({ period, slots: [slot] });
  }
  return groups;
}

/** "Mon–Sat" style summary of open days, or null when the open days are not one contiguous run. */
export function summarizeOpenDays(workingDays: WorkingDay[]): string | null {
  const short = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const open = [1, 2, 3, 4, 5, 6, 0].filter((day) =>
    workingDays.some((workingDay) => workingDay.dayOfWeek === day && workingDay.isOpen),
  );
  if (open.length === 0) return null;
  if (open.length === 7) return 'Open daily';
  const order = [1, 2, 3, 4, 5, 6, 0];
  const positions = open.map((day) => order.indexOf(day));
  const contiguous = positions.every((position, index) => index === 0 || position === positions[index - 1] + 1);
  if (!contiguous) return null;
  if (open.length === 1) return short[open[0]];
  return `${short[open[0]]}–${short[open[open.length - 1]]}`;
}
