import type { BusyInterval, WorkingDay } from '@/types/domain';

import {
  checkSlot,
  generateTimeSlots,
  groupSlotsByPeriod,
  isDayClosed,
  rangesOverlap,
  summarizeOpenDays,
} from './slots';

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

// 2027-01-06 is a Wednesday, 2027-01-10 a Sunday.
const WEDNESDAY = '2027-01-06';
const SUNDAY = '2027-01-10';

const workingDays: WorkingDay[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  dayOfWeek: day as WorkingDay['dayOfWeek'],
  isOpen: day !== 0,
  openMinutes: h(9),
  closeMinutes: h(12),
}));

const beforeOpening = { date: '2027-01-01', minutes: 0 };

describe('rangesOverlap', () => {
  it('treats adjacent ranges as not overlapping', () => {
    expect(rangesOverlap(h(10), h(10, 30), h(10, 30), h(11))).toBe(false);
    expect(rangesOverlap(h(10, 30), h(11), h(10), h(10, 30))).toBe(false);
  });

  it('detects partial and full overlaps', () => {
    expect(rangesOverlap(h(10), h(11), h(10, 30), h(11, 30))).toBe(true);
    expect(rangesOverlap(h(10), h(12), h(10, 30), h(11))).toBe(true);
    expect(rangesOverlap(h(10), h(10, 30), h(10), h(10, 30))).toBe(true);
  });
});

describe('generateTimeSlots', () => {
  const base = { date: WEDNESDAY, workingDays, busy: [] as BusyInterval[], now: beforeOpening };

  it('offers every half hour for a 30-minute service', () => {
    const slots = generateTimeSlots({ ...base, durationMinutes: 30 });
    expect(slots.map((slot) => slot.startMinutes)).toEqual([
      h(9),
      h(9, 30),
      h(10),
      h(10, 30),
      h(11),
      h(11, 30),
    ]);
    expect(slots.every((slot) => slot.available)).toBe(true);
    expect(slots[0].endMinutes).toBe(h(9, 30));
  });

  it('never offers a slot that runs past closing time', () => {
    const slots = generateTimeSlots({ ...base, durationMinutes: 90 });
    expect(slots.at(-1)?.startMinutes).toBe(h(10, 30));
    expect(slots.every((slot) => slot.endMinutes <= h(12))).toBe(true);
  });

  it('marks slots overlapping an existing booking as unavailable, keeping adjacent ones', () => {
    const busy = [{ date: WEDNESDAY, startMinutes: h(10), endMinutes: h(10, 30) }];
    const slots = generateTimeSlots({ ...base, busy, durationMinutes: 30 });
    const unavailable = slots.filter((slot) => !slot.available).map((slot) => slot.startMinutes);
    expect(unavailable).toEqual([h(10)]);
  });

  it('respects the service duration when checking conflicts', () => {
    const busy = [{ date: WEDNESDAY, startMinutes: h(10), endMinutes: h(10, 30) }];
    const slots = generateTimeSlots({ ...base, busy, durationMinutes: 60 });
    const unavailable = slots.filter((slot) => !slot.available).map((slot) => slot.startMinutes);
    expect(unavailable).toEqual([h(9, 30), h(10)]);
  });

  it('ignores busy intervals on other dates', () => {
    const busy = [{ date: '2027-01-07', startMinutes: h(9), endMinutes: h(12) }];
    const slots = generateTimeSlots({ ...base, busy, durationMinutes: 30 });
    expect(slots.every((slot) => slot.available)).toBe(true);
  });

  it('treats blocked periods like bookings', () => {
    const busy = [{ date: WEDNESDAY, startMinutes: h(11), endMinutes: h(12) }];
    const slots = generateTimeSlots({ ...base, busy, durationMinutes: 30 });
    expect(slots.filter((slot) => slot.available).at(-1)?.startMinutes).toBe(h(10, 30));
  });

  it('returns nothing on a closed day', () => {
    expect(generateTimeSlots({ ...base, date: SUNDAY, durationMinutes: 30 })).toEqual([]);
  });

  it('drops times that have already passed today', () => {
    const now = { date: WEDNESDAY, minutes: h(10) };
    const slots = generateTimeSlots({ ...base, now, durationMinutes: 30 });
    expect(slots.map((slot) => slot.startMinutes)).toEqual([h(10, 30), h(11), h(11, 30)]);
  });

  it('returns nothing for a past date', () => {
    const now = { date: '2027-01-07', minutes: 0 };
    expect(generateTimeSlots({ ...base, now, durationMinutes: 30 })).toEqual([]);
  });

  it('produces different slots for different working hours', () => {
    const friday = '2027-01-08';
    const longFriday = workingDays.map((day) => (day.dayOfWeek === 5 ? { ...day, closeMinutes: h(13) } : day));
    const slots = generateTimeSlots({ ...base, date: friday, workingDays: longFriday, durationMinutes: 30 });
    expect(slots.at(-1)?.startMinutes).toBe(h(12, 30));
  });
});

describe('checkSlot', () => {
  const base = { date: WEDNESDAY, durationMinutes: 30, workingDays, busy: [] as BusyInterval[], now: beforeOpening };

  it('accepts a free slot', () => {
    expect(checkSlot({ ...base, startMinutes: h(9) })).toBeNull();
  });

  it('explains why a slot is rejected', () => {
    expect(checkSlot({ ...base, startMinutes: h(8, 30) })).toBe('outside-hours');
    expect(checkSlot({ ...base, startMinutes: h(11, 45) })).toBe('outside-hours');
    expect(checkSlot({ ...base, date: SUNDAY, startMinutes: h(10) })).toBe('closed');
    expect(checkSlot({ ...base, startMinutes: h(9), now: { date: WEDNESDAY, minutes: h(9) } })).toBe('past');
    const busy = [{ date: WEDNESDAY, startMinutes: h(9, 15), endMinutes: h(9, 45) }];
    expect(checkSlot({ ...base, busy, startMinutes: h(9) })).toBe('unavailable');
  });
});

describe('isDayClosed', () => {
  it('is closed on non-working days and fully blocked days', () => {
    expect(isDayClosed(SUNDAY, workingDays, [])).toBe(true);
    expect(isDayClosed(WEDNESDAY, workingDays, [])).toBe(false);
    const fullDay = [{ date: WEDNESDAY, startMinutes: 0, endMinutes: 24 * 60 }];
    expect(isDayClosed(WEDNESDAY, workingDays, fullDay)).toBe(true);
    const partial = [{ date: WEDNESDAY, startMinutes: h(9), endMinutes: h(10) }];
    expect(isDayClosed(WEDNESDAY, workingDays, partial)).toBe(false);
  });
});

describe('groupSlotsByPeriod', () => {
  it('splits slots into morning, afternoon and evening', () => {
    const slots = [h(9), h(12), h(16, 30), h(17)].map((start) => ({
      startMinutes: start,
      endMinutes: start + 30,
      available: true,
    }));
    expect(groupSlotsByPeriod(slots).map((group) => [group.period, group.slots.length])).toEqual([
      ['Morning', 1],
      ['Afternoon', 2],
      ['Evening', 1],
    ]);
  });
});

describe('summarizeOpenDays', () => {
  it('summarises a contiguous run of open days', () => {
    expect(summarizeOpenDays(workingDays)).toBe('Mon–Sat');
    expect(summarizeOpenDays(workingDays.map((day) => ({ ...day, isOpen: true })))).toBe('Open daily');
  });

  it('returns null for a split week', () => {
    const split = workingDays.map((day) => (day.dayOfWeek === 3 ? { ...day, isOpen: false } : day));
    expect(summarizeOpenDays(split)).toBeNull();
  });
});
