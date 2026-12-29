import { Calendar, Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, ICON_STROKE } from '@/constants/theme';

import { AppText } from './app-text';

export interface SelectOption<T> {
  label: string;
  value: T;
}

interface SelectFieldProps<T> {
  /** Visible label above the field. Omit for compact fields that sit under their own heading. */
  label?: string;
  accessibilityLabel: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  error?: string;
  /** `md` is the 52px form field; `sm` is the 40px field on the working hours cards. */
  size?: 'md' | 'sm';
  icon?: 'chevron' | 'calendar';
}

/** A field that opens a bottom sheet of options. Replaces the web `<select>` in the designs. */
export function SelectField<T extends string | number>({
  label,
  accessibilityLabel,
  value,
  options,
  onChange,
  error,
  size = 'md',
  icon = 'chevron',
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((option) => option.value === value);
  const Icon = icon === 'calendar' ? Calendar : ChevronDown;
  const border = error ? 'border-error' : 'border-border';
  const fieldClass =
    size === 'md' ? `h-[52px] px-md bg-surface ${border}` : `h-10 px-sm bg-background ${border}`;

  return (
    <View className="w-full gap-sm">
      {label && <AppText variant="label-md">{label}</AppText>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel}: ${selected?.label ?? 'not set'}`}
        accessibilityHint="Opens a list of options"
        onPress={() => setOpen(true)}
        className={`flex-row items-center justify-between rounded-md border active:bg-surface-muted ${fieldClass}`}
      >
        <AppText variant={size === 'md' ? 'body-md' : 'body-sm'} tabular numberOfLines={1} className="flex-1">
          {selected?.label ?? ''}
        </AppText>
        <Icon
          size={size === 'md' && icon === 'calendar' ? 20 : 16}
          color={colors['secondary-text']}
          strokeWidth={ICON_STROKE}
        />
      </Pressable>
      {error && (
        <AppText variant="body-sm" tone="error">
          {error}
        </AppText>
      )}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityLabel="Close"
          className="flex-1 justify-end bg-primary/40"
          onPress={() => setOpen(false)}
        >
          <Pressable
            className="max-h-[60%] rounded-t-xl bg-surface pt-md"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <AppText variant="title-lg" className="px-page-x pb-sm">
              {accessibilityLabel}
            </AppText>
            <FlatList
              data={options}
              keyExtractor={(option) => String(option.value)}
              initialScrollIndex={Math.max(0, options.findIndex((option) => option.value === value))}
              getItemLayout={(_, index) => ({ length: 52, offset: 52 * index, index })}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      onChange(item.value);
                      setOpen(false);
                    }}
                    className="h-[52px] flex-row items-center justify-between border-b border-border px-page-x active:bg-surface-muted"
                  >
                    <AppText variant={isSelected ? 'label-lg' : 'body-md'} tabular>
                      {item.label}
                    </AppText>
                    {isSelected && <Check size={18} color={colors.primary} strokeWidth={2} />}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
