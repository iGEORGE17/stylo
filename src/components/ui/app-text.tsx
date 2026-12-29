import { Platform, Text, type TextProps, type TextStyle } from 'react-native';

const VARIANTS = {
  display: 'font-manrope-bold text-display-lg-mobile',
  'headline-lg': 'font-manrope-bold text-headline-lg',
  'headline-md': 'font-manrope-semibold text-headline-md',
  'title-lg': 'font-manrope-semibold text-title-lg',
  'title-md': 'font-manrope-semibold text-title-md',
  'body-lg': 'font-inter text-body-lg',
  'body-md': 'font-inter text-body-md',
  'body-sm': 'font-inter text-body-sm',
  'label-lg': 'font-inter-semibold text-label-lg',
  'label-md': 'font-inter-medium text-label-md',
  'label-sm': 'font-inter-semibold text-label-sm',
} as const;

const TONES = {
  default: 'text-on-background',
  secondary: 'text-secondary-text',
  muted: 'text-on-surface-muted',
  inverse: 'text-on-primary',
  error: 'text-error',
  success: 'text-success',
  olive: 'text-on-olive-tint',
  pending: 'text-on-pending-tint',
  'error-tint': 'text-on-error-tint',
} as const;

const TABULAR_NUMS: TextStyle = { fontVariant: ['tabular-nums'] };
// On web, NativeWind keeps stale classes on Text when a style array is also passed, so web uses the class.
const IS_WEB = Platform.OS === 'web';

export type TextVariant = keyof typeof VARIANTS;
export type TextTone = keyof typeof TONES;

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
  /** Equal-width digits for times, prices and references. */
  tabular?: boolean;
  className?: string;
}

/** Text using the Stitch typography tokens. Use `tone` for colour; `className` for layout only. */
export function AppText({
  variant = 'body-md',
  tone = 'default',
  tabular = false,
  className = '',
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      className={`${VARIANTS[variant]} ${TONES[tone]} ${tabular && IS_WEB ? 'tabular-nums' : ''} ${className}`}
      style={tabular && !IS_WEB ? [TABULAR_NUMS, style] : style}
      {...props}
    />
  );
}
