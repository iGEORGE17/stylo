import { formatTime } from '@/lib/time';

/** 6:00 AM to 11:30 PM in half-hour steps, for opening hours and blocked periods. */
export const TIME_OPTIONS = Array.from({ length: 36 }, (_, index) => {
  const minutes = 6 * 60 + index * 30;
  return { value: minutes, label: formatTime(minutes) };
});
