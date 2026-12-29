import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { colors, ICON_STROKE } from '@/constants/theme';

interface IconButtonProps {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** `bordered` is the 44px outlined button; `ghost` is the borderless edit/delete button. */
  variant?: 'bordered' | 'ghost';
  iconSize?: number;
  disabled?: boolean;
  /** Shows a small dot in the corner, such as for unread notifications. */
  dot?: boolean;
}

export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  variant = 'bordered',
  iconSize = variant === 'bordered' ? 20 : 16,
  disabled = false,
  dot = false,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      className={
        variant === 'bordered'
          ? 'h-11 w-11 items-center justify-center rounded-md border border-border bg-surface active:bg-surface-muted'
          : 'h-11 w-11 items-center justify-center rounded-md active:bg-surface-muted'
      }
    >
      <Icon
        size={iconSize}
        strokeWidth={ICON_STROKE}
        color={variant === 'bordered' && !disabled ? colors['on-surface'] : colors['secondary-text']}
      />
      {dot && (
        <View
          pointerEvents="none"
          className="absolute right-2 top-2 h-2 w-2 rounded-full border border-surface bg-error"
        />
      )}
    </Pressable>
  );
}
