import type { AuthError, PostgrestError, SupabaseClient, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { AppError, type AppErrorCode } from '@/data/errors';
import type { Repositories } from '@/data/repositories';
import { joinServiceNames } from '@/features/bookings/selection';
import { parseAuthLink } from '@/lib/auth-links';
import { normalizeBookingReference } from '@/lib/booking-reference';
import { normalizeNigerianPhone } from '@/lib/phone';
import { minutesToTimeString, timeStringToMinutes } from '@/lib/time';
import type {
  Appointment,
  AppointmentStatus,
  AuthSession,
  BlockedSlot,
  BookingLookup,
  CustomerNotification,
  CustomerProfile,
  DayOfWeek,
  GuestAppointment,
  NotificationKind,
  Service,
  ServiceIconName,
  ServiceInput,
  WorkingDay,
} from '@/types/domain';

interface ServiceRow {
  id: string;
  name: string;
  description: string | null;
  price_kobo: number;
  duration_minutes: number;
  icon: ServiceIconName | null;
  is_active: boolean;
}

interface AppointmentRow {
  id: string;
  booking_reference: string;
  service_id: string;
  price_kobo: number;
  customer_name: string;
  customer_phone: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  notes: string | null;
  customer_id: string | null;
  /** The first service; kept for bookings made before several services were allowed. */
  services: { name: string } | null;
  appointment_services: { position: number; service_id: string; services: { name: string } | null }[] | null;
}

interface NotificationRow {
  id: string;
  kind: NotificationKind;
  created_at: string;
  read_at: string | null;
  booking_reference: string;
  service_name: string;
  appointment_date: string;
  start_time: string;
}

interface ProfileRow {
  full_name: string | null;
  phone: string | null;
}

interface GuestBookingRow {
  booking_reference: string;
  service_name: string;
  price_kobo: number;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
}

interface WorkingHoursRow {
  day_of_week: number;
  opening_time: string;
  closing_time: string;
  is_open: boolean;
}

interface BlockedSlotRow {
  id: string;
  date: string;
  is_full_day: boolean;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
}

interface BusyRow {
  busy_date: string;
  start_time: string;
  end_time: string;
}

/** Error codes raised by the database functions in supabase/migrations. */
const DATABASE_ERRORS: AppErrorCode[] = [
  'SLOT_UNAVAILABLE',
  'NOT_FOUND',
  'NOT_CANCELLABLE',
  'INVALID_TRANSITION',
  'VALIDATION',
  'NOT_SIGNED_IN',
];

function toAppError(error: PostgrestError | Error): AppError {
  const known = DATABASE_ERRORS.find((code) => error.message === code);
  if (known) return new AppError(known);
  if ('code' in error) {
    if (error.code === '23503') return new AppError('SERVICE_IN_USE');
    if (error.code === '42501') return new AppError('NOT_ADMIN');
  }
  if (/network|fetch/i.test(error.message)) return new AppError('NETWORK');
  return new AppError('UNKNOWN');
}

/** Unwraps a Supabase response, converting failures into user-safe AppErrors. */
async function run<T>(request: PromiseLike<{ data: T | null; error: PostgrestError | null }>): Promise<T> {
  let response: { data: T | null; error: PostgrestError | null };
  try {
    response = await request;
  } catch (error) {
    throw toAppError(error instanceof Error ? error : new Error(String(error)));
  }
  if (response.error) throw toAppError(response.error);
  return response.data as T;
}

const SERVICE_COLUMNS = 'id, name, description, price_kobo, duration_minutes, icon, is_active';
const APPOINTMENT_COLUMNS =
  'id, booking_reference, service_id, price_kobo, customer_name, customer_phone, appointment_date, start_time, end_time, status, notes, customer_id, services(name), appointment_services(position, service_id, services(name))';

const toService = (row: ServiceRow): Service => ({
  id: row.id,
  name: row.name,
  description: row.description,
  priceKobo: row.price_kobo,
  durationMinutes: row.duration_minutes,
  icon: row.icon,
  isActive: row.is_active,
});

const fromServiceInput = (input: ServiceInput) => ({
  name: input.name,
  description: input.description,
  price_kobo: input.priceKobo,
  duration_minutes: input.durationMinutes,
  icon: input.icon,
  is_active: input.isActive,
});

const toAppointment = (row: AppointmentRow): Appointment => {
  const booked = [...(row.appointment_services ?? [])].sort((a, b) => a.position - b.position);
  return booked.length > 0
    ? {
        ...appointmentFields(row),
        serviceIds: booked.map((item) => item.service_id),
        serviceName: joinServiceNames(booked.map((item) => item.services?.name ?? 'Service')),
      }
    : { ...appointmentFields(row), serviceIds: [row.service_id], serviceName: row.services?.name ?? 'Service' };
};

const appointmentFields = (row: AppointmentRow) => ({
  id: row.id,
  reference: row.booking_reference,
  priceKobo: row.price_kobo,
  customerName: row.customer_name,
  customerPhone: row.customer_phone,
  date: row.appointment_date,
  startMinutes: timeStringToMinutes(row.start_time),
  endMinutes: timeStringToMinutes(row.end_time),
  status: row.status,
  notes: row.notes,
  customerId: row.customer_id,
});

const toGuestAppointment = (row: GuestBookingRow): GuestAppointment => ({
  reference: row.booking_reference,
  serviceName: row.service_name,
  priceKobo: row.price_kobo,
  date: row.appointment_date,
  startMinutes: timeStringToMinutes(row.start_time),
  endMinutes: timeStringToMinutes(row.end_time),
  status: row.status,
});

const toWorkingDay = (row: WorkingHoursRow): WorkingDay => ({
  dayOfWeek: row.day_of_week as DayOfWeek,
  isOpen: row.is_open,
  openMinutes: timeStringToMinutes(row.opening_time),
  closeMinutes: timeStringToMinutes(row.closing_time),
});

const toBlockedSlot = (row: BlockedSlotRow): BlockedSlot => ({
  id: row.id,
  date: row.date,
  isFullDay: row.is_full_day,
  startMinutes: row.start_time ? timeStringToMinutes(row.start_time) : 0,
  endMinutes: row.end_time ? timeStringToMinutes(row.end_time) : 24 * 60,
  reason: row.reason,
});

const toNotification = (row: NotificationRow): CustomerNotification => ({
  id: row.id,
  kind: row.kind,
  createdAt: row.created_at,
  read: row.read_at !== null,
  reference: row.booking_reference,
  serviceName: row.service_name,
  date: row.appointment_date,
  startMinutes: timeStringToMinutes(row.start_time),
});

const lookupParams = ({ reference, phone }: BookingLookup) => ({
  p_reference: normalizeBookingReference(reference) ?? '',
  p_phone: normalizeNigerianPhone(phone) ?? '',
});

const AUTH_ERRORS: Record<string, AppErrorCode> = {
  invalid_credentials: 'INVALID_CREDENTIALS',
  email_not_confirmed: 'EMAIL_NOT_CONFIRMED',
  user_already_exists: 'EMAIL_IN_USE',
  email_exists: 'EMAIL_IN_USE',
  weak_password: 'WEAK_PASSWORD',
  same_password: 'SAME_PASSWORD',
  otp_expired: 'AUTH_LINK_INVALID',
  flow_state_expired: 'AUTH_LINK_INVALID',
  flow_state_not_found: 'AUTH_LINK_INVALID',
  bad_code_verifier: 'AUTH_LINK_INVALID',
};

function toAuthAppError(error: AuthError): AppError {
  const known = error.code ? AUTH_ERRORS[error.code] : undefined;
  if (known) return new AppError(known);
  // supabase-js reports fetch failures without an HTTP status.
  if (!error.status) return new AppError('NETWORK');
  return new AppError('UNKNOWN');
}

// Required on web only: closes the provider pop-up when it redirects back.
WebBrowser.maybeCompleteAuthSession();

/** Where Supabase sends people back: `stylo://…` in builds, `exp://…/--/…` in Expo Go. */
const redirectUrl = (path: string) => Linking.createURL(path);

export function createSupabaseRepositories(supabase: SupabaseClient): Repositories {
  /** Admin rights and the profile are read from the database, never from client state. */
  const buildSession = async (user: User | null | undefined): Promise<AuthSession | null> => {
    if (!user) return null;
    const [admin, profile] = await Promise.all([
      supabase.rpc('is_admin'),
      supabase.from('customer_profiles').select('full_name, phone').eq('user_id', user.id).maybeSingle<ProfileRow>(),
    ]);
    const customerProfile: CustomerProfile | null = profile.data
      ? { fullName: profile.data.full_name, phone: profile.data.phone }
      : null;
    return { userId: user.id, email: user.email ?? '', isAdmin: admin.data === true, profile: customerProfile };
  };

  const sessionFromLink = async (url: string): Promise<AuthSession | null> => {
    const link = parseAuthLink(url);
    if (link.error) throw new AppError('AUTH_LINK_INVALID');
    if (link.code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(link.code);
      if (error) throw toAuthAppError(error);
      return buildSession(data.user);
    }
    if (link.accessToken && link.refreshToken) {
      const { data, error } = await supabase.auth.setSession({
        access_token: link.accessToken,
        refresh_token: link.refreshToken,
      });
      if (error) throw toAuthAppError(error);
      return buildSession(data.user);
    }
    return null;
  };

  return {
    services: {
      async listServices({ includeInactive = false } = {}) {
        let query = supabase.from('services').select(SERVICE_COLUMNS).order('name');
        if (!includeInactive) query = query.eq('is_active', true);
        return (await run(query)).map(toService);
      },
      async getService(id) {
        const row = await run<ServiceRow | null>(
          supabase.from('services').select(SERVICE_COLUMNS).eq('id', id).maybeSingle(),
        );
        return row ? toService(row) : null;
      },
      async createService(input) {
        return toService(
          await run(supabase.from('services').insert(fromServiceInput(input)).select(SERVICE_COLUMNS).single()),
        );
      },
      async updateService(id, input) {
        return toService(
          await run(
            supabase.from('services').update(fromServiceInput(input)).eq('id', id).select(SERVICE_COLUMNS).single(),
          ),
        );
      },
      async deleteService(id) {
        await run(supabase.from('services').delete().eq('id', id));
      },
    },

    bookings: {
      async createBooking(request) {
        const { data } = await supabase.auth.getSession();
        if (!data.session) throw new AppError('NOT_SIGNED_IN');
        const rows = await run(
          supabase.rpc('create_booking', {
            p_service_ids: request.serviceIds,
            p_date: request.date,
            p_start_time: minutesToTimeString(request.startMinutes),
            p_customer_name: request.customerName,
            p_customer_phone: request.customerPhone,
            p_notes: request.notes,
          }),
        );
        const row = (rows as GuestBookingRow[])[0];
        if (!row) throw new AppError('UNKNOWN');
        return toGuestAppointment(row);
      },
      async findBooking(lookup) {
        const rows = (await run(supabase.rpc('find_booking', lookupParams(lookup)))) as GuestBookingRow[];
        return rows[0] ? toGuestAppointment(rows[0]) : null;
      },
      async cancelBooking(lookup) {
        const rows = (await run(supabase.rpc('cancel_booking', lookupParams(lookup)))) as GuestBookingRow[];
        if (!rows[0]) throw new AppError('NOT_FOUND');
        return toGuestAppointment(rows[0]);
      },
      async listMyBookings() {
        const rows = (await run(supabase.rpc('list_my_bookings'))) as GuestBookingRow[];
        return rows.map(toGuestAppointment);
      },
      async cancelMyBooking(reference) {
        const rows = (await run(
          supabase.rpc('cancel_my_booking', { p_reference: normalizeBookingReference(reference) ?? '' }),
        )) as GuestBookingRow[];
        if (!rows[0]) throw new AppError('NOT_FOUND');
        return toGuestAppointment(rows[0]);
      },
    },

    availability: {
      async getAvailability(from, to) {
        const [hours, busy] = await Promise.all([
          run(supabase.from('working_hours').select('day_of_week, opening_time, closing_time, is_open')),
          run(supabase.rpc('get_busy_periods', { p_from: from, p_to: to })),
        ]);
        return {
          workingDays: hours.map(toWorkingDay),
          busy: (busy as BusyRow[]).map((row) => ({
            date: row.busy_date,
            startMinutes: timeStringToMinutes(row.start_time),
            endMinutes: timeStringToMinutes(row.end_time),
          })),
        };
      },
      async getWorkingDays() {
        const rows = await run(
          supabase.from('working_hours').select('day_of_week, opening_time, closing_time, is_open').order('day_of_week'),
        );
        return rows.map(toWorkingDay);
      },
      async saveWorkingDays(days) {
        const rows = await run(
          supabase
            .from('working_hours')
            .upsert(
              days.map((day) => ({
                day_of_week: day.dayOfWeek,
                opening_time: minutesToTimeString(day.openMinutes),
                closing_time: minutesToTimeString(day.closeMinutes),
                is_open: day.isOpen,
              })),
              { onConflict: 'day_of_week' },
            )
            .select('day_of_week, opening_time, closing_time, is_open'),
        );
        return rows.map(toWorkingDay);
      },
      async listBlockedSlots(fromDate) {
        const rows = await run(
          supabase
            .from('blocked_slots')
            .select('id, date, is_full_day, start_time, end_time, reason')
            .gte('date', fromDate)
            .order('date')
            .order('start_time', { nullsFirst: true }),
        );
        return rows.map(toBlockedSlot);
      },
      async createBlockedSlot(input) {
        const row = await run<BlockedSlotRow>(
          supabase
            .from('blocked_slots')
            .insert({
              date: input.date,
              is_full_day: input.isFullDay,
              start_time: input.isFullDay ? null : minutesToTimeString(input.startMinutes),
              end_time: input.isFullDay ? null : minutesToTimeString(input.endMinutes),
              reason: input.reason,
            })
            .select('id, date, is_full_day, start_time, end_time, reason')
            .single(),
        );
        return toBlockedSlot(row);
      },
      async deleteBlockedSlot(id) {
        await run(supabase.from('blocked_slots').delete().eq('id', id));
      },
    },

    appointments: {
      async listAppointments(date) {
        const rows = await run(
          supabase.from('appointments').select(APPOINTMENT_COLUMNS).eq('appointment_date', date).order('start_time'),
        );
        return (rows as unknown as AppointmentRow[]).map(toAppointment);
      },
      async getAppointment(id) {
        const row = await run<AppointmentRow | null>(
          supabase.from('appointments').select(APPOINTMENT_COLUMNS).eq('id', id).maybeSingle(),
        );
        return row ? toAppointment(row) : null;
      },
      async updateStatus(id, status) {
        const row = await run(
          supabase.from('appointments').update({ status }).eq('id', id).select(APPOINTMENT_COLUMNS).single(),
        );
        return toAppointment(row as unknown as AppointmentRow);
      },
    },

    notifications: {
      async listMyNotifications() {
        const rows = (await run(supabase.rpc('list_my_notifications'))) as NotificationRow[];
        return rows.map(toNotification);
      },
      async markAllRead() {
        await run(supabase.rpc('mark_my_notifications_read'));
      },
    },

    auth: {
      async getSession() {
        const { data } = await supabase.auth.getSession();
        return buildSession(data.session?.user);
      },
      async signIn(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw toAuthAppError(error);
        return (await buildSession(data.user))!;
      },
      async signUp({ fullName, phone, email, password }) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            // Read by the create_customer_profile trigger.
            data: { full_name: fullName, phone },
            emailRedirectTo: redirectUrl('auth/callback'),
          },
        });
        if (error) throw toAuthAppError(error);
        // With email confirmation on, an existing address returns a user with no identities.
        if (data.user && data.user.identities?.length === 0) throw new AppError('EMAIL_IN_USE');
        return { session: data.session ? await buildSession(data.user) : null };
      },
      async signInWithProvider(provider) {
        const redirectTo = redirectUrl('auth/callback');
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo, skipBrowserRedirect: true },
        });
        if (error || !data.url) throw new AppError('SOCIAL_SIGN_IN_FAILED');
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (result.type !== 'success') return null;
        const session = await sessionFromLink(result.url);
        if (!session) throw new AppError('SOCIAL_SIGN_IN_FAILED');
        return session;
      },
      async requestPasswordReset(email) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: redirectUrl('reset-password'),
        });
        if (error) throw toAuthAppError(error);
      },
      completeAuthLink: sessionFromLink,
      async updatePassword(password) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw toAuthAppError(error);
      },
      async signOut() {
        const { error } = await supabase.auth.signOut();
        if (error) throw new AppError('NETWORK');
      },
      onSessionChange(listener) {
        let latest = 0;
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          const call = ++latest;
          // supabase-js must not be awaited inside this callback, so the lookup runs on the next tick.
          setTimeout(async () => {
            const next = await buildSession(session?.user).catch(() => null);
            if (call === latest) listener(next);
          }, 0);
        });
        return () => data.subscription.unsubscribe();
      },
    },
  };
}
