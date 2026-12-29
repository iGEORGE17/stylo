import { APPOINTMENT_STATUSES, type AppointmentStatus } from '@/types/domain';

import { canGuestCancel, canTransition, isActiveStatus } from './status';

describe('canTransition', () => {
  const allowed: [AppointmentStatus, AppointmentStatus][] = [
    ['pending', 'confirmed'],
    ['pending', 'cancelled'],
    ['confirmed', 'completed'],
    ['confirmed', 'cancelled'],
  ];

  it('allows only the defined transitions', () => {
    for (const from of APPOINTMENT_STATUSES) {
      for (const to of APPOINTMENT_STATUSES) {
        const expected = allowed.some(([a, b]) => a === from && b === to);
        expect([from, to, canTransition(from, to)]).toEqual([from, to, expected]);
      }
    }
  });
});

describe('isActiveStatus', () => {
  it('treats pending and confirmed as holding a slot', () => {
    expect(APPOINTMENT_STATUSES.filter(isActiveStatus)).toEqual(['pending', 'confirmed']);
  });
});

describe('canGuestCancel', () => {
  const now = { date: '2027-01-06', minutes: 600 };

  it('allows cancelling an upcoming active appointment', () => {
    expect(canGuestCancel({ status: 'pending', date: '2027-01-06', startMinutes: 660 }, now)).toBe(true);
    expect(canGuestCancel({ status: 'confirmed', date: '2027-01-07', startMinutes: 540 }, now)).toBe(true);
  });

  it('refuses appointments that have started, passed or are finished', () => {
    expect(canGuestCancel({ status: 'confirmed', date: '2027-01-06', startMinutes: 600 }, now)).toBe(false);
    expect(canGuestCancel({ status: 'pending', date: '2027-01-05', startMinutes: 900 }, now)).toBe(false);
    expect(canGuestCancel({ status: 'completed', date: '2027-01-08', startMinutes: 600 }, now)).toBe(false);
    expect(canGuestCancel({ status: 'cancelled', date: '2027-01-08', startMinutes: 600 }, now)).toBe(false);
  });
});
