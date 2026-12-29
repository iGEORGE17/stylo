import { dayOfWeek, type SalonNow } from '@/lib/time';
import type { Appointment, BlockedSlot, Minutes, WorkingDay } from '@/types/domain';

import { isActiveStatus } from './status';

export interface TodaySummary {
  /** Appointments today that are not cancelled. */
  booked: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  /** The appointment under way, or the next one today. */
  upNext: Appointment | null;
  /** The next appointment today that has not started yet. */
  nextArrival: Appointment | null;
  /** Pending and confirmed appointments after `upNext` that have not finished. */
  lineup: Appointment[];
  completedToday: Appointment[];
  cancelledToday: Appointment[];
}

/** The admin's view of today (salon time) from that day's appointments. */
export function summarizeToday(appointments: Appointment[], now: SalonNow): TodaySummary {
  const today = appointments
    .filter((appointment) => appointment.date === now.date)
    .sort((a, b) => a.startMinutes - b.startMinutes);
  const count = (status: Appointment['status']) => today.filter((item) => item.status === status).length;
  const stillToCome = today.filter((item) => isActiveStatus(item.status) && item.endMinutes > now.minutes);

  return {
    booked: today.filter((item) => item.status !== 'cancelled').length,
    confirmed: count('confirmed'),
    pending: count('pending'),
    cancelled: count('cancelled'),
    upNext: stillToCome[0] ?? null,
    nextArrival: stillToCome.find((item) => item.startMinutes > now.minutes) ?? null,
    lineup: stillToCome.slice(1),
    completedToday: today.filter((item) => item.status === 'completed'),
    cancelledToday: today.filter((item) => item.status === 'cancelled'),
  };
}

export type OpeningToday =
  | { open: true; openMinutes: Minutes; closeMinutes: Minutes }
  | { open: false; reason: 'closed-day' | 'blocked' };

/** Whether the salon opens today: its weekly hours, unless the whole day is blocked. */
export function openingToday(
  now: SalonNow,
  workingDays: WorkingDay[],
  blockedSlots: BlockedSlot[],
): OpeningToday {
  const day = workingDays.find((candidate) => candidate.dayOfWeek === dayOfWeek(now.date));
  if (!day?.isOpen) return { open: false, reason: 'closed-day' };
  if (blockedSlots.some((slot) => slot.date === now.date && slot.isFullDay)) {
    return { open: false, reason: 'blocked' };
  }
  return { open: true, openMinutes: day.openMinutes, closeMinutes: day.closeMinutes };
}
