import { Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useState, type Ref } from 'react';
import { Pressable, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';

import { colors, ICON_STROKE } from '@/constants/theme';

import { AppText } from './app-text';

export interface TextFieldProps extends Omit<TextInputProps, 'className'> {
  label: string;
  optional?: boolean;
  error?: string;
  /** Fixed text shown in a separated box before the input, such as "+234" or "₦". */
  prefix?: string;
  /** Icon inside the prefix box (sign-up phone field), which then uses the muted style. */
  prefixIcon?: LucideIcon;
  /** Line icon at the start of the field (auth screens). */
  icon?: LucideIcon;
  /** Password field with a show/hide button. */
  revealable?: boolean;
  ref?: Ref<TextInputInstance>;
}

export function TextField({
  label,
  optional,
  error,
  prefix,
  prefixIcon: PrefixIcon,
  icon: Icon,
  revealable,
  multiline,
  secureTextEntry,
  ref,
  onFocus,
  onBlur,
  ...props
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const border = error ? 'border-error' : focused ? 'border-primary' : 'border-border';
  const inRow = Boolean(prefix || Icon || revealable);
  const inputClass = multiline
    ? 'min-h-[92px] px-md pb-md pt-md'
    : prefix
      ? 'h-full flex-1 px-md'
      : inRow
        ? 'h-full flex-1'
        : 'h-[52px] px-md';
  const RevealIcon = revealed ? EyeOff : Eye;

  const input = (
    <TextInput
      ref={ref}
      accessibilityLabel={label}
      placeholderTextColor={colors['secondary-text']}
      multiline={multiline}
      secureTextEntry={revealable ? !revealed : secureTextEntry}
      textAlignVertical={multiline ? 'top' : 'center'}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      className={`font-inter text-[14px] text-on-surface ${inputClass} ${inRow ? '' : `rounded-md border bg-surface ${border}`}`}
      {...props}
    />
  );

  return (
    <View className="w-full gap-sm">
      <AppText variant="label-md">
        {label}
        {optional && (
          <AppText variant="body-sm" tone="secondary">
            {' (optional)'}
          </AppText>
        )}
      </AppText>
      {prefix ? (
        <View className={`h-[52px] w-full flex-row items-center overflow-hidden rounded-md border bg-surface ${border}`}>
          <View
            className={`h-full flex-row items-center gap-xs border-r border-border px-md ${PrefixIcon ? 'bg-surface-muted' : 'bg-background'}`}
          >
            {PrefixIcon && <PrefixIcon size={16} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />}
            <AppText variant="label-md" tone={PrefixIcon ? 'muted' : 'default'} tabular>
              {prefix}
            </AppText>
          </View>
          {input}
        </View>
      ) : inRow ? (
        <View className={`h-[52px] w-full flex-row items-center gap-sm rounded-md border bg-surface px-md ${border}`}>
          {Icon && <Icon size={20} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />}
          {input}
          {revealable && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
              onPress={() => setRevealed((value) => !value)}
              hitSlop={12}
            >
              <RevealIcon size={20} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />
            </Pressable>
          )}
        </View>
      ) : (
        input
      )}
      {error && (
        <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

type FormTextFieldProps<T extends FieldValues> = Omit<TextFieldProps, 'value' | 'onChangeText' | 'error'> & {
  control: Control<T>;
  name: Path<T>;
};

/** TextField bound to a react-hook-form field, with its validation message shown inline. */
export function FormTextField<T extends FieldValues>({ control, name, ...props }: FormTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          ref={field.ref}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
