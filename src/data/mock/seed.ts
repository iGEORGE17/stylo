import { joinServiceNames } from '@/features/bookings/selection';
import { addDays } from '@/lib/time';
import type {
  Appointment,
  BlockedSlot,
  CustomerProfile,
  DateKey,
  NotificationKind,
  Service,
  WorkingDay,
} from '@/types/domain';

const h = (hours: number, minutes = 0) => hours * 60 + minutes;
const naira = (amount: number) => amount * 100;

export interface MockUser {
  id: string;
  email: string;
  password: string;
  isAdmin: boolean;
  profile: CustomerProfile;
}

export interface MockNotification {
  id: string;
  userId: string;
  appointmentId: string;
  kind: NotificationKind;
  createdAt: string;
  readAt: string | null;
}

export interface MockDatabase {
  users: MockUser[];
  notifications: MockNotification[];
  services: Service[];
  appointments: Appointment[];
  workingDays: WorkingDay[];
  blockedSlots: BlockedSlot[];
}

/** Mock-mode only sign-ins. Never used with Supabase. */
export const MOCK_ADMIN = { email: 'admin@stylolagos.ng', password: 'stylo-demo' } as const;
export const MOCK_CUSTOMER = { email: 'amaka.nwosu@gmail.com', password: 'stylo-demo' } as const;
const AMAKA_ID = 'mock-customer-amaka';

/** A future booking that can be looked up and cancelled in mock mode. */
const MOCK_LOOKUP = { reference: 'ST-7KQ4MX', phone: '803 456 7890' } as const;

const services: Service[] = [
  {
    id: 'svc-haircut',
    name: 'Haircut',
    description: 'Precision cut and style.',
    priceKobo: naira(3000),
    durationMinutes: 30,
    icon: 'scissors',
    isActive: true,
  },
  {
    id: 'svc-haircut-beard',
    name: 'Haircut & beard',
    description: 'Precision haircut paired with beard trim and clean line-up.',
    priceKobo: naira(4500),
    durationMinutes: 45,
    icon: 'grooming',
    isActive: true,
  },
  {
    id: 'svc-beard',
    name: 'Beard grooming',
    description: 'Beard shape, trim and line-up.',
    priceKobo: naira(1500),
    durationMinutes: 20,
    icon: 'beard',
    isActive: true,
  },
  {
    id: 'svc-braiding',
    name: 'Hair braiding',
    description: 'Box braids, cornrows and twists.',
    priceKobo: naira(8000),
    durationMinutes: 120,
    icon: 'braid',
    isActive: true,
  },
  {
    id: 'svc-wash',
    name: 'Wash & treatment',
    description: 'Cleanse, deep condition and blow-dry.',
    priceKobo: naira(4000),
    durationMinutes: 45,
    icon: 'wash',
    isActive: true,
  },
  {
    id: 'svc-wig',
    name: 'Wig installation',
    description: 'Fitting, install and styling.',
    priceKobo: naira(7000),
    durationMinutes: 90,
    icon: 'wig',
    isActive: false,
  },
];

const workingDays: WorkingDay[] = [
  { dayOfWeek: 0, isOpen: false, openMinutes: h(9), closeMinutes: h(19) },
  { dayOfWeek: 1, isOpen: true, openMinutes: h(9), closeMinutes: h(19) },
  { dayOfWeek: 2, isOpen: true, openMinutes: h(9), closeMinutes: h(19) },
  { dayOfWeek: 3, isOpen: true, openMinutes: h(9), closeMinutes: h(19) },
  { dayOfWeek: 4, isOpen: true, openMinutes: h(9), closeMinutes: h(19) },
  { dayOfWeek: 5, isOpen: true, openMinutes: h(9), closeMinutes: h(20) },
  { dayOfWeek: 6, isOpen: true, openMinutes: h(9), closeMinutes: h(20) },
];

type SeedAppointment = Omit<Appointment, 'serviceName' | 'priceKobo' | 'endMinutes' | 'customerId'> & {
  dayOffset: number;
  customerId?: string;
};

const seedAppointments: Omit<SeedAppointment, 'date'>[] = [
  {
    id: 'apt-1',
    reference: 'ST-H3RP8C',
    serviceIds: ['svc-haircut'],
    customerName: 'Chinedu Okafor',
    customerPhone: '+2348034567890',
    dayOffset: 0,
    startMinutes: h(10),
    status: 'pending',
    notes: 'Low fade on the sides, keep length on top.',
  },
  {
    id: 'apt-2',
    reference: 'ST-N6WB2T',
    customerId: AMAKA_ID,
    serviceIds: ['svc-braiding'],
    customerName: 'Amaka Nwosu',
    customerPhone: '+2348051234567',
    dayOffset: 0,
    startMinutes: h(11, 30),
    status: 'confirmed',
    notes: null,
  },
  {
    id: 'apt-3',
    reference: 'ST-Q9ZK4D',
    serviceIds: ['svc-haircut-beard'],
    customerName: 'Tunde Adebayo',
    customerPhone: '+2348092345678',
    dayOffset: 0,
    startMinutes: h(14),
    status: 'confirmed',
    notes: 'Clean taper fade and neat beard line-up.',
  },
  {
    id: 'apt-4',
    reference: 'ST-F2JM7V',
    serviceIds: ['svc-wig'],
    customerName: 'Zainab Bello',
    customerPhone: '+2347061234567',
    dayOffset: 0,
    startMinutes: h(15),
    status: 'pending',
    notes: null,
  },
  {
    id: 'apt-5',
    reference: 'ST-C8XR3L',
    serviceIds: ['svc-beard'],
    customerName: 'Damilola Adeyemi',
    customerPhone: '+2349031234567',
    dayOffset: 0,
    startMinutes: h(9),
    status: 'completed',
    notes: null,
  },
  {
    id: 'apt-6',
    reference: 'ST-W4KP9S',
    serviceIds: ['svc-wash', 'svc-haircut'],
    customerName: 'Ngozi Umeh',
    customerPhone: '+2348122345678',
    dayOffset: 1,
    startMinutes: h(10),
    status: 'pending',
    notes: null,
  },
  {
    id: 'apt-7',
    reference: MOCK_LOOKUP.reference,
    serviceIds: ['svc-haircut'],
    customerName: 'Chinedu Okafor',
    customerPhone: '+2348034567890',
    dayOffset: 2,
    startMinutes: h(10),
    status: 'confirmed',
    notes: null,
  },
  {
    id: 'apt-8',
    reference: 'ST-Y7HD5G',
    serviceIds: ['svc-braiding'],
    customerName: 'Funke Akindele',
    customerPhone: '+2348163456789',
    dayOffset: 2,
    startMinutes: h(13),
    status: 'confirmed',
    notes: 'Medium knotless braids, waist length.',
  },
  {
    id: 'apt-9',
    reference: 'ST-P3MV8R',
    customerId: AMAKA_ID,
    serviceIds: ['svc-wash'],
    customerName: 'Amaka Nwosu',
    customerPhone: '+2348051234567',
    dayOffset: 5,
    startMinutes: h(11),
    status: 'pending',
    notes: null,
  },
];

/** Fresh mock data, dated relative to `today` so the demo always has current appointments. */
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

export function createSeed(today: DateKey): MockDatabase {
  const byId = new Map(services.map((service) => [service.id, service]));
  const appointments = seedAppointments.map(({ dayOffset, customerId, ...appointment }) => {
    const booked = appointment.serviceIds.map((id) => byId.get(id)!);
    return {
      ...appointment,
      customerId: customerId ?? null,
      date: addDays(today, dayOffset),
      serviceName: joinServiceNames(booked.map((service) => service.name)),
      priceKobo: booked.reduce((total, service) => total + service.priceKobo, 0),
      endMinutes: appointment.startMinutes + booked.reduce((total, service) => total + service.durationMinutes, 0),
    };
  });

  return {
    users: [
      { id: 'mock-admin', ...MOCK_ADMIN, isAdmin: true, profile: { fullName: null, phone: null } },
      {
        id: AMAKA_ID,
        ...MOCK_CUSTOMER,
        isAdmin: false,
        profile: { fullName: 'Amaka Nwosu', phone: '+2348051234567' },
      },
    ],
    notifications: [
      { id: 'ntf-1', userId: AMAKA_ID, appointmentId: 'apt-2', kind: 'booked', createdAt: hoursAgo(50), readAt: hoursAgo(49) },
      { id: 'ntf-2', userId: AMAKA_ID, appointmentId: 'apt-2', kind: 'confirmed', createdAt: hoursAgo(26), readAt: hoursAgo(25) },
      { id: 'ntf-3', userId: AMAKA_ID, appointmentId: 'apt-9', kind: 'booked', createdAt: hoursAgo(2), readAt: null },
    ],
    services: services.map((service) => ({ ...service })),
    appointments,
    workingDays: workingDays.map((day) => ({ ...day })),
    blockedSlots: [
      {
        id: 'blk-1',
        date: addDays(today, 3),
        isFullDay: false,
        startMinutes: h(12),
        endMinutes: h(14),
        reason: 'Salon break',
      },
      {
        id: 'blk-2',
        date: addDays(today, 9),
        isFullDay: true,
        startMinutes: 0,
        endMinutes: 24 * 60,
        reason: 'Salon maintenance',
      },
    ],
  };
}
