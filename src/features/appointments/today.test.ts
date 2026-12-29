import type { Appointment, BlockedSlot, WorkingDay } from '@/types/domain';

import { openingToday, summarizeToday } from './today';

let nextId = 0;
const appointment = (overrides: Partial<Appointment>): Appointment => ({
  id: `apt-${(nextId += 1)}`,
  reference: 'ST-AAAAAA',
  serviceIds: ['svc-1'],
  serviceName: 'Haircut',
  priceKobo: 300_000,
  customerName: 'Ada Obi',
  customerPhone: '+2348030000000',
  date: '2027-01-06',
  startMinutes: 600,
  endMinutes: 630,
  status: 'confirmed',
  notes: null,
  customerId: null,
  ...overrides,
});

// Wednesday 6 January 2027, 10:15 at the salon.
const now = { date: '2027-01-06', minutes: 615 };

describe('summarizeToday', () => {
  it('counts today by status and orders what is still to come', () => {
    const summary = summarizeToday(
      [
        appointment({ startMinutes: 720, endMinutes: 750, status: 'pending' }),
        appointment({ startMinutes: 540, endMinutes: 570, status: 'completed' }),
        appointment({ startMinutes: 600, endMinutes: 630 }), // under way
        appointment({ startMinutes: 660, endMinutes: 690, status: 'cancelled' }),
        appointment({ startMinutes: 840, endMinutes: 870 }),
        appointment({ date: '2027-01-07' }), // another day
      ],
      now,
    );
    expect(summary).toMatchObject({ booked: 4, confirmed: 2, pending: 1, cancelled: 1 });
    expect(summary.upNext?.startMinutes).toBe(600);
    expect(summary.nextArrival?.startMinutes).toBe(720);
    expect(summary.lineup.map((item) => item.startMinutes)).toEqual([720, 840]);
    expect(summary.completedToday.map((item) => item.startMinutes)).toEqual([540]);
    expect(summary.cancelledToday.map((item) => item.startMinutes)).toEqual([660]);
  });

  it('has nothing up next once the day is done', () => {
    const summary = summarizeToday([appointment({ startMinutes: 540, endMinutes: 570 })], now);
    expect(summary.upNext).toBeNull();
    expect(summary.nextArrival).toBeNull();
    expect(summary.lineup).toEqual([]);
  });
});

describe('openingToday', () => {
  const wednesday: WorkingDay = { dayOfWeek: 3, isOpen: true, openMinutes: 540, closeMinutes: 1140 };
  const fullDay: BlockedSlot = {
    id: 'blk-1',
    date: '2027-01-06',
    isFullDay: true,
    startMinutes: 0,
    endMinutes: 1440,
    reason: null,
  };

  it('uses the weekly hours', () => {
    expect(openingToday(now, [wednesday], [])).toEqual({ open: true, openMinutes: 540, closeMinutes: 1140 });
    expect(openingToday(now, [{ ...wednesday, isOpen: false }], [])).toEqual({ open: false, reason: 'closed-day' });
  });

  it('is closed when the whole day is blocked, but not for a partial block', () => {
    expect(openingToday(now, [wednesday], [fullDay])).toEqual({ open: false, reason: 'blocked' });
    expect(
      openingToday(now, [wednesday], [{ ...fullDay, isFullDay: false, startMinutes: 720, endMinutes: 780 }]),
    ).toMatchObject({ open: true });
  });
});
