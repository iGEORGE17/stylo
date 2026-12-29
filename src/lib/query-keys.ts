import type { DateKey } from '@/types/domain';

export const queryKeys = {
  services: (includeInactive: boolean) => ['services', { includeInactive }] as const,
  allServices: ['services'] as const,
  service: (id: string) => ['services', 'detail', id] as const,
  availability: (from: DateKey, to: DateKey) => ['available-slots', from, to] as const,
  allAvailability: ['available-slots'] as const,
  appointments: (date: DateKey) => ['appointments', date] as const,
  allAppointments: ['appointments'] as const,
  appointment: (id: string) => ['appointment-details', id] as const,
  workingHours: ['working-hours'] as const,
  blockedSlots: ['blocked-slots'] as const,
  myBookings: (userId: string) => ['my-bookings', userId] as const,
  allMyBookings: ['my-bookings'] as const,
  myNotifications: (userId: string) => ['my-notifications', userId] as const,
  allMyNotifications: ['my-notifications'] as const,
};
