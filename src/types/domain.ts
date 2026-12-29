/** Calendar date in the salon's time zone, formatted `YYYY-MM-DD`. */
export type DateKey = string;

/** Minutes since midnight in the salon's time zone (0–1440). */
export type Minutes = number;

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const SERVICE_ICONS = ['scissors', 'grooming', 'beard', 'braid', 'wash', 'wig'] as const;
export type ServiceIconName = (typeof SERVICE_ICONS)[number];

export interface Service {
  id: string;
  name: string;
  description: string | null;
  /** Price in kobo (₦1 = 100 kobo). */
  priceKobo: number;
  durationMinutes: number;
  icon: ServiceIconName | null;
  isActive: boolean;
}

export type ServiceInput = Omit<Service, 'id'>;

export interface Appointment {
  id: string;
  reference: string;
  /** The booked services in the order chosen; they run back to back from `startMinutes`. */
  serviceIds: string[];
  /** Every booked service's name, e.g. "Haircut + Beard grooming". */
  serviceName: string;
  /** Total price captured when the booking was made. */
  priceKobo: number;
  customerName: string;
  /** E.164, e.g. +2348034567890. */
  customerPhone: string;
  date: DateKey;
  startMinutes: Minutes;
  endMinutes: Minutes;
  status: AppointmentStatus;
  notes: string | null;
  /** The customer's account when they booked while signed in; null for guest bookings. */
  customerId: string | null;
}

/** What a guest may see about their own booking. */
export type GuestAppointment = Pick<
  Appointment,
  'reference' | 'serviceName' | 'priceKobo' | 'date' | 'startMinutes' | 'endMinutes' | 'status'
>;

export type BookingReceipt = GuestAppointment;

export interface BookingRequest {
  /** One to `MAX_SERVICES_PER_BOOKING` different services, in the order they will be done. */
  serviceIds: string[];
  date: DateKey;
  startMinutes: Minutes;
  customerName: string;
  customerPhone: string;
  notes: string | null;
}

export interface BookingLookup {
  reference: string;
  phone: string;
}

/** 0 = Sunday … 6 = Saturday. */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface WorkingDay {
  dayOfWeek: DayOfWeek;
  isOpen: boolean;
  openMinutes: Minutes;
  closeMinutes: Minutes;
}

export interface BlockedSlot {
  id: string;
  date: DateKey;
  isFullDay: boolean;
  /** 0 when `isFullDay`. */
  startMinutes: Minutes;
  /** 1440 when `isFullDay`. */
  endMinutes: Minutes;
  reason: string | null;
}

export type BlockedSlotInput = Omit<BlockedSlot, 'id'>;

/** A period that cannot be booked: an active appointment or a blocked period. */
export interface BusyInterval {
  date: DateKey;
  startMinutes: Minutes;
  endMinutes: Minutes;
}

export interface AvailabilityData {
  workingDays: WorkingDay[];
  busy: BusyInterval[];
}

export interface CustomerProfile {
  fullName: string | null;
  /** E.164, e.g. +2348034567890. */
  phone: string | null;
}

/** A signed-in account. Every account is a customer; some are also the salon admin. */
export interface AuthSession {
  userId: string;
  email: string;
  isAdmin: boolean;
  profile: CustomerProfile | null;
}

export type SocialProvider = 'apple' | 'google';

export const NOTIFICATION_KINDS = ['booked', 'confirmed', 'completed', 'cancelled'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

/** An in-app update about one of the signed-in customer's bookings. */
export interface CustomerNotification {
  id: string;
  kind: NotificationKind;
  /** ISO timestamp. */
  createdAt: string;
  read: boolean;
  reference: string;
  serviceName: string;
  date: DateKey;
  startMinutes: Minutes;
}

export interface SignUpInput {
  fullName: string;
  /** E.164. */
  phone: string;
  email: string;
  password: string;
}
