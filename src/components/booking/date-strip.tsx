import { Pressable, ScrollView } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { dayParts, formatLongDate } from '@/lib/time';
import type { DateKey } from '@/types/domain';

interface DateStripProps {
  dates: DateKey[];
  selected: DateKey | null;
  isClosed: (date: DateKey) => boolean;
  onSelect: (date: DateKey) => void;
}

/** Horizontally scrolling day picker from "Booking Flow 1". Closed days are shown but disabled. */
export function DateStrip({ dates, selected, isClosed, onSelect }: DateStripProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel="Select date"
      contentContainerClassName="gap-sm px-page-x pb-xs"
      className="-mx-page-x"
    >
      {dates.map((date) => {
        const { weekday, day } = dayParts(date);
        const closed = isClosed(date);
        const active = date === selected;
        const container = active
          ? 'bg-primary border-primary'
          : closed
            ? 'bg-surface-muted border-border'
            : 'bg-surface border-border active:bg-surface-muted';
        return (
          <Pressable
            key={date}
            accessibilityRole="radio"
            accessibilityLabel={`${formatLongDate(date)}${closed ? ', closed' : ''}`}
            accessibilityState={{ selected: active, disabled: closed }}
            disabled={closed}
            onPress={() => onSelect(date)}
            className={`w-16 items-center justify-center rounded-lg border py-md ${container}`}
          >
            <AppText variant="label-sm" tone={active ? 'inverse' : closed ? 'muted' : 'secondary'} className={active ? 'opacity-80' : ''}>
              {weekday}
            </AppText>
            <AppText variant="title-md" tone={active ? 'inverse' : closed ? 'muted' : 'default'} tabular className="mt-xs">
              {day}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
