import type { ImageSourcePropType } from 'react-native';

export const SALON = {
  name: 'Stylo',
  /** The all-caps wordmark used beside the logo tile and on the splash. */
  wordmark: 'STYLO',
  tagline: 'UNISEX SALON',
  address: '14 Admiralty Way, Lekki Phase 1, Lagos',
  paymentMethod: 'At the salon',
  heroImage: require('../../assets/images/salon/salon-interior.jpg') as ImageSourcePropType,
} as const;

/** How many days ahead customers can book. */
export const BOOKING_WINDOW_DAYS = 14;
