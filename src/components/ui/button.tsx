import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { colors, ICON_STROKE } from '@/constants/theme';

import { AppText } from './app-text';

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** `compact` is the 52px "with icon" size from the design system. */
  size?: 'default' | 'compact';
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  className?: string;
}

const CONTAINER: Record<ButtonVariant, string> = {
  primary: 'w-full bg-primary rounded-md px-lg active:opacity-90',
  secondary: 'w-full bg-surface border border-border rounded-md px-lg active:bg-surface-muted',
  destructive: 'h-11 px-md rounded-md active:bg-error-tint',
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'default',
  icon: Icon,
  disabled = false,
  loading = false,
  accessibilityHint,
  className = '',
}: ButtonProps) {
  const inactive = disabled || loading;
  const muted = disabled && variant !== 'destructive';
  const height = variant === 'destructive' ? '' : size === 'compact' ? 'h-[52px]' : 'h-14';
  const containerClass = muted
    ? `w-full bg-surface-muted rounded-md px-lg ${height}`
    : `${CONTAINER[variant]} ${height}`;
  const tone = muted ? 'muted' : variant === 'primary' ? 'inverse' : variant === 'destructive' ? 'error' : 'default';
  const foreground = variant === 'primary' && !muted ? colors['on-primary'] : colors['on-surface'];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      className={`items-center justify-center ${containerClass} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'destructive' ? colors.error : foreground} />
      ) : (
        <View className="flex-row items-center gap-sm">
          {Icon && <Icon size={16} color={foreground} strokeWidth={ICON_STROKE} />}
          <AppText variant={variant === 'destructive' ? 'label-md' : 'label-lg'} tone={tone}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}
