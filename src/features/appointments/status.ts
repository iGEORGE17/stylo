import { isPast, type SalonNow } from '@/lib/time';
import type { Appointment, AppointmentStatus } from '@/types/domain';

const TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Pending and confirmed appointments hold their time slot. */
export function isActiveStatus(status: AppointmentStatus): boolean {
  return status === 'pending' || status === 'confirmed';
}

/** Guests may cancel an active appointment that has not started yet. */
export function canGuestCancel(
  appointment: Pick<Appointment, 'status' | 'date' | 'startMinutes'>,
  now: SalonNow,
): boolean {
  return (
    isActiveStatus(appointment.status) && !isPast(appointment.date, appointment.startMinutes, now)
  );
}
