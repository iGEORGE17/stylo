import { z } from 'zod';

import { parseNairaInput } from '@/lib/money';
import { SERVICE_ICONS } from '@/types/domain';

const MAX_PRICE_KOBO = 10_000_000 * 100;

export const serviceFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter a service name.').max(60, 'Keep the name under 60 characters.'),
  description: z.string().trim().max(300, 'Keep the description under 300 characters.'),
  price: z.string().refine((value) => {
    const kobo = parseNairaInput(value);
    return kobo !== null && kobo > 0 && kobo <= MAX_PRICE_KOBO;
  }, 'Enter a price in naira, e.g. 4,500.'),
  durationMinutes: z.number().int().positive('Choose a duration.').max(8 * 60),
  icon: z.enum(SERVICE_ICONS).nullable(),
  isActive: z.boolean(),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;
