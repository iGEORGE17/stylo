import type { Service } from '@/types/domain';

import { joinServiceNames, summarizeSelection, toggleServiceId } from './selection';

const service = (id: string, name: string, durationMinutes: number, priceKobo: number, isActive = true): Service => ({
  id,
  name,
  description: null,
  durationMinutes,
  priceKobo,
  icon: null,
  isActive,
});

const menu = [
  service('cut', 'Haircut', 30, 300_000),
  service('beard', 'Beard grooming', 20, 150_000),
  service('wig', 'Wig installation', 90, 700_000, false),
];

describe('toggleServiceId', () => {
  it('adds in order and removes on a second tap', () => {
    expect(toggleServiceId([], 'cut')).toEqual(['cut']);
    expect(toggleServiceId(['cut'], 'beard')).toEqual(['cut', 'beard']);
    expect(toggleServiceId(['cut', 'beard'], 'cut')).toEqual(['beard']);
  });

  it('stops at the limit', () => {
    expect(toggleServiceId(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
    expect(toggleServiceId(['a', 'b'], 'a', 2)).toEqual(['b']);
  });
});

describe('summarizeSelection', () => {
  it('combines names, length and price in the order chosen', () => {
    expect(summarizeSelection(['beard', 'cut'], menu)).toMatchObject({
      name: 'Beard grooming + Haircut',
      durationMinutes: 50,
      priceKobo: 450_000,
    });
  });

  it('is empty without a choice or when a chosen service is no longer offered', () => {
    expect(summarizeSelection([], menu)).toBeNull();
    expect(summarizeSelection(['cut', 'wig'], menu)).toBeNull();
    expect(summarizeSelection(['cut', 'gone'], menu)).toBeNull();
  });
});

describe('joinServiceNames', () => {
  it('joins with a plus', () => {
    expect(joinServiceNames(['Haircut'])).toBe('Haircut');
    expect(joinServiceNames(['Haircut', 'Beard grooming'])).toBe('Haircut + Beard grooming');
  });
});
