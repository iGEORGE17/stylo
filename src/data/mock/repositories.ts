import * as Crypto from 'expo-crypto';

import { AppError } from '@/data/errors';
import type { Repositories } from '@/data/repositories';
import { canGuestCancel, canTransition, isActiveStatus } from '@/features/appointments/status';
import { checkSlot } from '@/features/availability/slots';
import { bookingRequestSchema } from '@/features/bookings/schema';
import { summarizeSelection } from '@/features/bookings/selection';
import { generateBookingReference, normalizeBookingReference } from '@/lib/booking-reference';
import { normalizeNigerianPhone } from '@/lib/phone';
import { salonNow } from '@/lib/time';
import type {
  Appointment,
  AppointmentStatus,
  AuthSession,
  BookingLookup,
  BusyInterval,
  DateKey,
  GuestAppointment,
} from '@/types/domain';

import { createSeed, type MockUser } from './seed';

const LATENCY_MS = 300;

const delay = () => new Promise((resolve) => setTimeout(resolve, LATENCY_MS));

function toGuestAppointment(appointment: Appointment): GuestAppointment {
  const { reference, serviceName, priceKobo, date, startMinutes, endMinutes, status } = appointment;
  return { reference, serviceName, priceKobo, date, startMinutes, endMinutes, status };
}

function toSession(user: MockUser): AuthSession {
  return { userId: user.id, email: user.email, isAdmin: user.isAdmin, profile: { ...user.profile } };
}

/** In-memory backend that mirrors the server rules. Data resets when the app reloads. */
export function createMockRepositories(): Repositories {
  const db = createSeed(salonNow().date);
  let session: AuthSession | null = null;
  const sessionListeners = new Set<(session: AuthSession | null) => void>();

  const busyIntervals = (from: DateKey, to: DateKey): BusyInterval[] => [
    ...db.appointments.filter((appointment) => isActiveStatus(appointment.status)),
    ...db.blockedSlots,
  ]
    .filter((interval) => interval.date >= from && interval.date <= to)
    .map(({ date, startMinutes, endMinutes }) => ({ date, startMinutes, endMinutes }));

  const findGuestAppointment = ({ reference, phone }: BookingLookup) => {
    const normalizedReference = normalizeBookingReference(reference);
    const normalizedPhone = normalizeNigerianPhone(phone);
    return db.appointments.find(
      (appointment) =>
        appointment.reference === normalizedReference && appointment.customerPhone === normalizedPhone,
    );
  };

  const setSession = (next: AuthSession | null) => {
    session = next;
    sessionListeners.forEach((listener) => listener(next));
  };

  const signInAs = (user: MockUser) => {
    const next = toSession(user);
    setSession(next);
    return next;
  };

  const currentUser = () => db.users.find((user) => user.id === session?.userId);

  const requireAdmin = () => {
    if (!session?.isAdmin) throw new AppError('NOT_ADMIN');
  };

  // Mirrors the notify_customer trigger: customers hear about their bookings, except their own cancellations.
  const notify = (appointment: Appointment, kind: 'booked' | AppointmentStatus) => {
    if (!appointment.customerId || kind === 'pending') return;
    if (kind === 'cancelled' && session?.userId === appointment.customerId) return;
    db.notifications.push({
      id: Crypto.randomUUID(),
      userId: appointment.customerId,
      appointmentId: appointment.id,
      kind,
      createdAt: new Date().toISOString(),
      readAt: null,
    });
  };

  const myAppointments = () => {
    if (!session) throw new AppError('NOT_FOUND');
    return db.appointments.filter((appointment) => appointment.customerId === session?.userId);
  };

  return {
    services: {
      async listServices({ includeInactive = false } = {}) {
        await delay();
        return db.services
          .filter((service) => includeInactive || service.isActive)
          .map((service) => ({ ...service }));
      },
      async getService(id) {
        await delay();
        const service = db.services.find((candidate) => candidate.id === id);
        return service ? { ...service } : null;
      },
      async createService(input) {
        await delay();
        requireAdmin();
        const service = { ...input, id: Crypto.randomUUID() };
        db.services.push(service);
        return { ...service };
      },
      async updateService(id, input) {
        await delay();
        requireAdmin();
        const index = db.services.findIndex((service) => service.id === id);
        if (index === -1) throw new AppError('NOT_FOUND', 'This service no longer exists.');
        db.services[index] = { ...input, id };
        return { ...db.services[index] };
      },
      async deleteService(id) {
        await delay();
        requireAdmin();
        if (db.appointments.some((appointment) => appointment.serviceIds.includes(id))) {
          throw new AppError('SERVICE_IN_USE');
        }
        db.services = db.services.filter((service) => service.id !== id);
      },
    },

    bookings: {
      async createBooking(request) {
        await delay();
        // Same as the database: booking needs a signed-in account.
        if (!session) throw new AppError('NOT_SIGNED_IN');
        const parsed = bookingRequestSchema.safeParse({ ...request, notes: request.notes ?? '' });
        if (!parsed.success) throw new AppError('VALIDATION');
        // Same as the database: every service must still be offered; they run back to back.
        const selection = summarizeSelection(request.serviceIds, db.services);
        if (!selection) throw new AppError('NOT_FOUND', 'A chosen service is no longer available.');

        const rejection = checkSlot({
          date: request.date,
          startMinutes: request.startMinutes,
          durationMinutes: selection.durationMinutes,
          workingDays: db.workingDays,
          busy: busyIntervals(request.date, request.date),
          now: salonNow(),
        });
        if (rejection) throw new AppError('SLOT_UNAVAILABLE');

        let reference = generateBookingReference(Crypto.getRandomBytes);
        while (db.appointments.some((appointment) => appointment.reference === reference)) {
          reference = generateBookingReference(Crypto.getRandomBytes);
        }

        const appointment: Appointment = {
          id: Crypto.randomUUID(),
          reference,
          serviceIds: [...request.serviceIds],
          serviceName: selection.name,
          priceKobo: selection.priceKobo,
          customerName: parsed.data.customerName,
          customerPhone: normalizeNigerianPhone(parsed.data.customerPhone)!,
          date: request.date,
          startMinutes: request.startMinutes,
          endMinutes: request.startMinutes + selection.durationMinutes,
          status: 'pending',
          notes: parsed.data.notes || null,
          customerId: session?.userId ?? null,
        };
        db.appointments.push(appointment);
        notify(appointment, 'booked');

        // Same as the database: fill blank profile fields so the next booking is prefilled.
        const user = currentUser();
        if (user) {
          user.profile.fullName ??= appointment.customerName;
          user.profile.phone ??= appointment.customerPhone;
          setSession(toSession(user));
        }
        return toGuestAppointment(appointment);
      },
      async findBooking(lookup) {
        await delay();
        const appointment = findGuestAppointment(lookup);
        return appointment ? toGuestAppointment(appointment) : null;
      },
      async cancelBooking(lookup) {
        await delay();
        const appointment = findGuestAppointment(lookup);
        if (!appointment) throw new AppError('NOT_FOUND', 'We could not find that booking.');
        if (!canGuestCancel(appointment, salonNow())) throw new AppError('NOT_CANCELLABLE');
        appointment.status = 'cancelled';
        notify(appointment, 'cancelled');
        return toGuestAppointment(appointment);
      },
      async listMyBookings() {
        await delay();
        return myAppointments()
          .sort((a, b) => b.date.localeCompare(a.date) || b.startMinutes - a.startMinutes)
          .map(toGuestAppointment);
      },
      async cancelMyBooking(reference) {
        await delay();
        const appointment = myAppointments().find(
          (candidate) => candidate.reference === normalizeBookingReference(reference),
        );
        if (!appointment) throw new AppError('NOT_FOUND', 'We could not find that booking.');
        if (!canGuestCancel(appointment, salonNow())) throw new AppError('NOT_CANCELLABLE');
        appointment.status = 'cancelled';
        return toGuestAppointment(appointment);
      },
    },

    availability: {
      async getAvailability(from, to) {
        await delay();
        return {
          workingDays: db.workingDays.map((day) => ({ ...day })),
          busy: busyIntervals(from, to),
        };
      },
      async getWorkingDays() {
        await delay();
        return db.workingDays.map((day) => ({ ...day }));
      },
      async saveWorkingDays(days) {
        await delay();
        requireAdmin();
        db.workingDays = days.map((day) => ({ ...day }));
        return db.workingDays.map((day) => ({ ...day }));
      },
      async listBlockedSlots(fromDate) {
        await delay();
        requireAdmin();
        return db.blockedSlots
          .filter((slot) => slot.date >= fromDate)
          .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes)
          .map((slot) => ({ ...slot }));
      },
      async createBlockedSlot(input) {
        await delay();
        requireAdmin();
        const slot = { ...input, id: Crypto.randomUUID() };
        db.blockedSlots.push(slot);
        return { ...slot };
      },
      async deleteBlockedSlot(id) {
        await delay();
        requireAdmin();
        db.blockedSlots = db.blockedSlots.filter((slot) => slot.id !== id);
      },
    },

    appointments: {
      async listAppointments(date) {
        await delay();
        requireAdmin();
        return db.appointments
          .filter((appointment) => appointment.date === date)
          .sort((a, b) => a.startMinutes - b.startMinutes)
          .map((appointment) => ({ ...appointment }));
      },
      async getAppointment(id) {
        await delay();
        requireAdmin();
        const appointment = db.appointments.find((candidate) => candidate.id === id);
        return appointment ? { ...appointment } : null;
      },
      async updateStatus(id, status) {
        await delay();
        requireAdmin();
        const appointment = db.appointments.find((candidate) => candidate.id === id);
        if (!appointment) throw new AppError('NOT_FOUND', 'This appointment no longer exists.');
        if (!canTransition(appointment.status, status)) throw new AppError('INVALID_TRANSITION');
        appointment.status = status;
        notify(appointment, status);
        return { ...appointment };
      },
    },

    notifications: {
      async listMyNotifications() {
        await delay();
        if (!session) throw new AppError('NOT_SIGNED_IN');
        const byId = new Map(db.appointments.map((appointment) => [appointment.id, appointment]));
        return db.notifications
          .filter((notification) => notification.userId === session?.userId && byId.has(notification.appointmentId))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .slice(0, 50)
          .map((notification) => {
            const appointment = byId.get(notification.appointmentId)!;
            return {
              id: notification.id,
              kind: notification.kind,
              createdAt: notification.createdAt,
              read: notification.readAt !== null,
              reference: appointment.reference,
              serviceName: appointment.serviceName,
              date: appointment.date,
              startMinutes: appointment.startMinutes,
            };
          });
      },
      async markAllRead() {
        await delay();
        const now = new Date().toISOString();
        for (const notification of db.notifications) {
          if (notification.userId === session?.userId && !notification.readAt) notification.readAt = now;
        }
      },
    },

    auth: {
      async getSession() {
        return session;
      },
      async signIn(email, password) {
        await delay();
        const user = db.users.find((candidate) => candidate.email === email.trim().toLowerCase());
        if (!user || user.password !== password) throw new AppError('INVALID_CREDENTIALS');
        return signInAs(user);
      },
      async signUp({ fullName, phone, email, password }) {
        await delay();
        const normalizedEmail = email.trim().toLowerCase();
        if (db.users.some((user) => user.email === normalizedEmail)) throw new AppError('EMAIL_IN_USE');
        const user: MockUser = {
          id: Crypto.randomUUID(),
          email: normalizedEmail,
          password,
          isAdmin: false,
          profile: { fullName, phone },
        };
        db.users.push(user);
        return { session: signInAs(user) };
      },
      async signInWithProvider(provider) {
        await delay();
        // No real Apple or Google sign-in in mock mode: sign in as a demo account for that provider.
        const email = `${provider}.customer@stylo.test`;
        let user = db.users.find((candidate) => candidate.email === email);
        if (!user) {
          user = {
            id: Crypto.randomUUID(),
            email,
            password: Crypto.randomUUID(),
            isAdmin: false,
            profile: { fullName: provider === 'apple' ? 'Apple Customer' : 'Google Customer', phone: null },
          };
          db.users.push(user);
        }
        return signInAs(user);
      },
      async requestPasswordReset() {
        await delay();
      },
      async completeAuthLink() {
        return session;
      },
      async updatePassword(password) {
        await delay();
        const user = currentUser();
        if (!user) throw new AppError('AUTH_LINK_INVALID');
        if (user.password === password) throw new AppError('SAME_PASSWORD');
        user.password = password;
      },
      async signOut() {
        setSession(null);
      },
      onSessionChange(listener) {
        sessionListeners.add(listener);
        return () => sessionListeners.delete(listener);
      },
    },
  };
}
