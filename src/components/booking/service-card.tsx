import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { ServiceIcon } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { colors } from '@/constants/theme';
import type { ServiceSelection } from '@/features/bookings/selection';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import type { Service } from '@/types/domain';

/**
 * Service row on the home screen ("card-interactive"). Tapping adds it to or removes it from the
 * booking; customers can choose several.
 */
export function ServiceCard({
  service,
  selected,
  onPress,
}: {
  service: Service;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${service.name}, ${formatDuration(service.durationMinutes)}, ${formatNaira(service.priceKobo)}`}
      accessibilityHint={selected ? 'Removes this service from your booking' : 'Adds this service to your booking'}
      onPress={onPress}
      className={`w-full flex-row items-center justify-between gap-md rounded-lg border bg-surface p-md active:bg-surface-muted ${selected ? 'border-primary' : 'border-border'}`}
    >
      <View className="flex-1 flex-row items-center gap-md">
        <ServiceIconTile service={service} />
        <View className="flex-1">
          <AppText variant="title-md">{service.name}</AppText>
          <AppText variant="body-sm" tone="secondary">
            {formatDuration(service.durationMinutes)}
          </AppText>
        </View>
      </View>
      <View className="flex-row items-center gap-sm">
        <AppText variant="title-md" tabular>
          {formatNaira(service.priceKobo)}
        </AppText>
        <View
          className={`h-5 w-5 items-center justify-center rounded-full border ${selected ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
        >
          {selected && <Check size={12} color={colors['on-primary']} strokeWidth={2.5} />}
        </View>
      </View>
    </Pressable>
  );
}

/** Compact, non-interactive summary of the chosen services ("card-elevated"), with a total for several. */
export function SelectedServicesCard({ selection }: { selection: ServiceSelection }) {
  if (selection.services.length === 1) {
    const [service] = selection.services;
    return (
      <View className="w-full flex-row items-center justify-between gap-md rounded-lg border border-border bg-surface p-md">
        <View className="flex-1 flex-row items-center gap-sm">
          <ServiceIconTile service={service!} size="sm" />
          <View className="flex-1">
            <AppText variant="title-md">{service!.name}</AppText>
            <AppText variant="body-sm" tone="secondary">
              {formatDuration(service!.durationMinutes)}
            </AppText>
          </View>
        </View>
        <AppText variant="title-md" tabular>
          {formatNaira(service!.priceKobo)}
        </AppText>
      </View>
    );
  }
  return (
    <View className="w-full gap-sm rounded-lg border border-border bg-surface p-md">
      {selection.services.map((service) => (
        <View key={service.id} className="flex-row items-center justify-between gap-md">
          <View className="flex-1 flex-row items-center gap-sm">
            <ServiceIconTile service={service} size="sm" />
            <View className="flex-1">
              <AppText variant="title-md">{service.name}</AppText>
              <AppText variant="body-sm" tone="secondary">
                {formatDuration(service.durationMinutes)}
              </AppText>
            </View>
          </View>
          <AppText variant="body-md" tabular>
            {formatNaira(service.priceKobo)}
          </AppText>
        </View>
      ))}
      <View className="flex-row items-center justify-between border-t border-border pt-sm">
        <AppText variant="body-sm" tone="secondary">
          {`Total · ${formatDuration(selection.durationMinutes)}`}
        </AppText>
        <AppText variant="title-md" tabular>
          {formatNaira(selection.priceKobo)}
        </AppText>
      </View>
    </View>
  );
}

export function ServiceIconTile({ service, size = 'md' }: { service: Pick<Service, 'icon' | 'isActive'>; size?: 'md' | 'sm' }) {
  return (
    <View
      className={`items-center justify-center rounded-md border border-border bg-background ${size === 'md' ? 'h-10 w-10' : 'h-9 w-9'}`}
    >
      <ServiceIcon
        name={service.icon}
        size={size === 'md' ? 20 : 16}
        color={service.isActive ? colors['on-surface'] : colors['secondary-text']}
      />
    </View>
  );
}
