import { Pressable, View } from 'react-native';

interface ToggleProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
  /** `md` (48×28) on the service form; `sm` (44×24) in lists. */
  size?: 'md' | 'sm';
}

export function Toggle({ value, onValueChange, accessibilityLabel, size = 'sm' }: ToggleProps) {
  const track = size === 'md' ? 'h-7 w-12' : 'h-6 w-11';
  const thumb = size === 'md' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      hitSlop={10}
      className={`${track} flex-row items-center rounded-full p-1 ${value ? 'justify-end bg-primary' : 'justify-start bg-surface-muted'}`}
    >
      <View
        className={`${thumb} rounded-full ${value ? 'bg-on-primary' : 'border border-border bg-surface'}`}
      />
    </Pressable>
  );
}
