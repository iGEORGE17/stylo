import { formatShortDate, formatTime } from '@/lib/time';
import type { CustomerNotification } from '@/types/domain';

export interface NotificationMessage {
  title: string;
  body: string;
}

/** The words shown for a notification; the salon only sends these four. */
export function describeNotification(notification: CustomerNotification): NotificationMessage {
  const when = `${formatShortDate(notification.date)} at ${formatTime(notification.startMinutes)}`;
  const service = notification.serviceName;
  switch (notification.kind) {
    case 'booked':
      return {
        title: 'Booking received',
        body: `${service} on ${when}. The salon will confirm it shortly.`,
      };
    case 'confirmed':
      return { title: 'Booking confirmed', body: `See you on ${when} for your ${service}.` };
    case 'completed':
      return { title: 'Thanks for visiting', body: `Your ${service} appointment is complete.` };
    case 'cancelled':
      return { title: 'Booking cancelled', body: `Your ${service} on ${when} was cancelled.` };
  }
}
