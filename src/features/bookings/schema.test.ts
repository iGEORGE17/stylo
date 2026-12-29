import { bookingLookupSchema, bookingRequestSchema, customerDetailsSchema, NOTES_MAX_LENGTH } from './schema';

const valid = { customerName: 'Chinedu Okafor', customerPhone: '803 456 7890', notes: '' };

const errorsFor = (input: unknown) => {
  const result = customerDetailsSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('customerDetailsSchema', () => {
  it('accepts valid details with empty notes', () => {
    expect(errorsFor(valid)).toEqual([]);
  });

  it('requires a name', () => {
    expect(errorsFor({ ...valid, customerName: '  ' })).toEqual(['customerName']);
  });

  it('requires a phone number', () => {
    expect(errorsFor({ ...valid, customerPhone: '' })).toEqual(['customerPhone']);
  });

  it.each(['803 456 7890', '08034567890', '+234 803 456 7890', '2348034567890', '909-123-4567'])(
    'accepts the Nigerian number %s',
    (customerPhone) => {
      expect(errorsFor({ ...valid, customerPhone })).toEqual([]);
    },
  );

  it.each(['12345', '603 456 7890', '803 456 789', '+44 7700 900123'])('rejects %s', (customerPhone) => {
    expect(errorsFor({ ...valid, customerPhone })).toEqual(['customerPhone']);
  });

  it('limits notes length', () => {
    expect(errorsFor({ ...valid, notes: 'a'.repeat(NOTES_MAX_LENGTH) })).toEqual([]);
    expect(errorsFor({ ...valid, notes: 'a'.repeat(NOTES_MAX_LENGTH + 1) })).toEqual(['notes']);
  });
});

describe('bookingRequestSchema', () => {
  const request = {
    serviceIds: ['svc-haircut', 'svc-beard'],
    date: '2027-01-06',
    startMinutes: 600,
    customerName: 'Tunde Adebayo',
    customerPhone: '803 456 7890',
    notes: '',
  };

  it('accepts several different services', () => {
    expect(bookingRequestSchema.safeParse(request).success).toBe(true);
  });

  it('needs one to four different services', () => {
    expect(bookingRequestSchema.safeParse({ ...request, serviceIds: [] }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...request, serviceIds: ['a', 'a'] }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...request, serviceIds: ['a', 'b', 'c', 'd', 'e'] }).success).toBe(false);
  });
});

describe('bookingLookupSchema', () => {
  it('accepts a reference typed loosely', () => {
    expect(bookingLookupSchema.safeParse({ reference: 'st 7kq4mx', phone: '08034567890' }).success).toBe(true);
  });

  it('rejects malformed references', () => {
    expect(bookingLookupSchema.safeParse({ reference: 'ST-00124', phone: '08034567890' }).success).toBe(false);
  });
});
