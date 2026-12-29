import type { CustomerNotification } from '@/types/domain';

import { describeNotification } from './messages';

const base: CustomerNotification = {
  id: 'ntf-1',
  kind: 'booked',
  createdAt: '2027-01-05T09:00:00Z',
  read: false,
  reference: 'ST-7KQ4MX',
  serviceName: 'Haircut',
  date: '2027-01-07',
  startMinutes: 600,
};

describe('describeNotification', () => {
  it('words each kind of notification', () => {
    expect(describeNotification(base)).toEqual({
      title: 'Booking received',
      body: 'Haircut on Thu, 7 Jan at 10:00 AM. The salon will confirm it shortly.',
    });
    expect(describeNotification({ ...base, kind: 'confirmed' }).body).toBe(
      'See you on Thu, 7 Jan at 10:00 AM for your Haircut.',
    );
    expect(describeNotification({ ...base, kind: 'completed' }).title).toBe('Thanks for visiting');
    expect(describeNotification({ ...base, kind: 'cancelled' }).body).toBe(
      'Your Haircut on Thu, 7 Jan at 10:00 AM was cancelled.',
    );
  });
});
