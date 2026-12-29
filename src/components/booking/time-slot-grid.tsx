import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { groupSlotsByPeriod, type TimeSlot } from '@/features/availability/slots';
import { formatTime } from '@/lib/time';
import type { Minutes } from '@/types/domain';

interface TimeSlotGridProps {
  slots: TimeSlot[];
  selected: Minutes | null;
  onSelect: (startMinutes: Minutes) => void;
}

/** Morning / Afternoon / Evening groups of three-column time buttons. Taken times are struck through. */
export function TimeSlotGrid({ slots, selected, onSelect }: TimeSlotGridProps) {
  return (
    <View className="gap-lg">
      {groupSlotsByPeriod(slots).map((group) => (
        <View key={group.period} className="gap-sm">
          <AppText variant="label-md" tone="secondary" accessibilityRole="header">
            {group.period}
          </AppText>
          <View className="-m-xs flex-row flex-wrap">
            {group.slots.map((slot) => (
              <View key={slot.startMinutes} className="w-1/3 p-xs">
                <SlotButton
                  slot={slot}
                  selected={slot.startMinutes === selected}
                  onPress={() => onSelect(slot.startMinutes)}
                />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function SlotButton({ slot, selected, onPress }: { slot: TimeSlot; selected: boolean; onPress: () => void }) {
  const label = formatTime(slot.startMinutes);
  const container = selected
    ? 'bg-primary border-primary'
    : slot.available
      ? 'bg-surface border-border active:bg-surface-muted'
      : 'bg-surface-muted border-border';
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={slot.available ? label : `${label}, unavailable`}
      accessibilityState={{ selected, disabled: !slot.available }}
      disabled={!slot.available}
      onPress={onPress}
      className={`h-11 items-center justify-center rounded-md border ${container}`}
    >
      <AppText
        variant="label-md"
        tone={selected ? 'inverse' : slot.available ? 'default' : 'muted'}
        tabular
        className={slot.available ? '' : 'line-through'}
      >
        {label}
      </AppText>
    </Pressable>
  );
}
