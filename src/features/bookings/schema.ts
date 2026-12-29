import { z } from 'zod';

import { MAX_SERVICES_PER_BOOKING } from '@/constants/salon';
import { normalizeBookingReference } from '@/lib/booking-reference';
import { normalizeNigerianPhone } from '@/lib/phone';
import { isDateKey, MINUTES_PER_DAY } from '@/lib/time';

export const NOTES_MAX_LENGTH = 300;

const phoneField = z
  .string()
  .trim()
  .min(1, { error: 'Enter your phone number.', abort: true })
  .refine((value) => normalizeNigerianPhone(value) !== null, 'Enter a valid Nigerian mobile number, e.g. 803 456 7890.');

export const customerDetailsSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Enter your full name.')
    .max(80, 'Keep your name under 80 characters.'),
  customerPhone: phoneField,
  notes: z.string().trim().max(NOTES_MAX_LENGTH, `Keep notes under ${NOTES_MAX_LENGTH} characters.`),
});

export type CustomerDetails = z.infer<typeof customerDetailsSchema>;

/** The full request, validated again before it is sent. */
export const bookingRequestSchema = customerDetailsSchema.extend({
  serviceIds: z
    .array(z.string().min(1))
    .min(1, 'Choose a service.')
    .max(MAX_SERVICES_PER_BOOKING, `Choose up to ${MAX_SERVICES_PER_BOOKING} services.`)
    .refine((ids) => new Set(ids).size === ids.length, 'Choose each service once.'),
  date: z.string().refine(isDateKey, 'Choose a date.'),
  startMinutes: z.number().int().min(0).max(MINUTES_PER_DAY - 1),
});

export const bookingLookupSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(1, { error: 'Enter your booking reference.', abort: true })
    .refine((value) => normalizeBookingReference(value) !== null, 'References look like ST-7KQ4MX.'),
  phone: phoneField,
});

export type BookingLookupForm = z.infer<typeof bookingLookupSchema>;
