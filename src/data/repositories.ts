import type {
  Appointment,
  AppointmentStatus,
  AuthSession,
  AvailabilityData,
  BlockedSlot,
  BlockedSlotInput,
  BookingLookup,
  BookingReceipt,
  BookingRequest,
  CustomerNotification,
  DateKey,
  GuestAppointment,
  Service,
  ServiceInput,
  SignUpInput,
  SocialProvider,
  WorkingDay,
} from '@/types/domain';

export interface ServiceRepository {
  listServices(options?: { includeInactive?: boolean }): Promise<Service[]>;
  getService(id: string): Promise<Service | null>;
  createService(input: ServiceInput): Promise<Service>;
  updateService(id: string, input: ServiceInput): Promise<Service>;
  deleteService(id: string): Promise<void>;
}

/** Operations a guest can perform. The backend is the final authority on availability. */
export interface BookingRepository {
  createBooking(request: BookingRequest): Promise<BookingReceipt>;
  findBooking(lookup: BookingLookup): Promise<GuestAppointment | null>;
  cancelBooking(lookup: BookingLookup): Promise<GuestAppointment>;
  /** The signed-in customer's own bookings, newest first. */
  listMyBookings(): Promise<GuestAppointment[]>;
  cancelMyBooking(reference: string): Promise<GuestAppointment>;
}

export interface AvailabilityRepository {
  /** Opening hours plus busy intervals (bookings and blocks) without any customer data. */
  getAvailability(from: DateKey, to: DateKey): Promise<AvailabilityData>;
  getWorkingDays(): Promise<WorkingDay[]>;
  saveWorkingDays(days: WorkingDay[]): Promise<WorkingDay[]>;
  listBlockedSlots(fromDate: DateKey): Promise<BlockedSlot[]>;
  createBlockedSlot(input: BlockedSlotInput): Promise<BlockedSlot>;
  deleteBlockedSlot(id: string): Promise<void>;
}

/** Admin-only appointment management. */
export interface AppointmentRepository {
  listAppointments(date: DateKey): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment | null>;
  updateStatus(id: string, status: AppointmentStatus): Promise<Appointment>;
}

export interface AuthRepository {
  getSession(): Promise<AuthSession | null>;
  signIn(email: string, password: string): Promise<AuthSession>;
  /** `session` is null when the account must confirm its email first. */
  signUp(input: SignUpInput): Promise<{ session: AuthSession | null }>;
  /** Resolves to null when the customer closes the provider's sign-in page. */
  signInWithProvider(provider: SocialProvider): Promise<AuthSession | null>;
  requestPasswordReset(email: string): Promise<void>;
  /** Finishes sign-in from an email link (confirmation or password reset) that opened the app. */
  completeAuthLink(url: string): Promise<AuthSession | null>;
  updatePassword(password: string): Promise<void>;
  signOut(): Promise<void>;
  onSessionChange(listener: (session: AuthSession | null) => void): () => void;
}

/** The signed-in customer's in-app notifications. */
export interface NotificationRepository {
  listMyNotifications(): Promise<CustomerNotification[]>;
  markAllRead(): Promise<void>;
}

export interface Repositories {
  services: ServiceRepository;
  bookings: BookingRepository;
  availability: AvailabilityRepository;
  appointments: AppointmentRepository;
  auth: AuthRepository;
  notifications: NotificationRepository;
}
