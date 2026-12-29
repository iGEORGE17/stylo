import { z } from 'zod';

import { isDateKey } from '@/lib/time';
import type { DayOfWeek } from '@/types/domain';

const minutes = z.number().int().min(0).max(24 * 60);

const workingDaySchema = z
  .object({
    dayOfWeek: z.custom<DayOfWeek>(
      (value) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6,
    ),
    isOpen: z.boolean(),
    openMinutes: minutes,
    closeMinutes: minutes,
  })
  .refine((day) => !day.isOpen || day.openMinutes < day.closeMinutes, {
    message: 'Opening time must be before closing time.',
    path: ['closeMinutes'],
  });

export const workingHoursFormSchema = z.object({ days: z.array(workingDaySchema).length(7) });

export type WorkingHoursFormValues = z.infer<typeof workingHoursFormSchema>;

export const blockedSlotFormSchema = z
  .object({
    date: z.string().refine(isDateKey, 'Choose a date.'),
    isFullDay: z.boolean(),
    startMinutes: minutes,
    endMinutes: minutes,
    reason: z.string().trim().max(120, 'Keep the reason under 120 characters.'),
  })
  .refine((block) => block.isFullDay || block.startMinutes < block.endMinutes, {
    message: 'End time must be after start time.',
    path: ['endMinutes'],
  });

export type BlockedSlotFormValues = z.infer<typeof blockedSlotFormSchema>;
