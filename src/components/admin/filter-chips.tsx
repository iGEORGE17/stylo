import { Pressable, ScrollView } from 'react-native';

import { AppText } from '@/components/ui/app-text';

interface FilterChipsProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}

export function FilterChips<T extends string>({ options, value, onChange, accessibilityLabel }: FilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className="-mx-page-x"
      contentContainerClassName="gap-sm px-page-x pb-xs"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            className={`min-h-9 justify-center rounded-full px-md py-sm ${active ? 'bg-primary' : 'border border-border bg-surface active:bg-surface-muted'}`}
          >
            <AppText variant="label-md" tone={active ? 'inverse' : 'default'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
