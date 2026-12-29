import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { ServiceIcon } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { colors, ICON_STROKE } from '@/constants/theme';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import type { Service } from '@/types/domain';

/** Tappable service row on the home screen ("card-interactive"). */
export function ServiceCard({ service, onPress }: { service: Service; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${service.name}, ${formatDuration(service.durationMinutes)}, ${formatNaira(service.priceKobo)}`}
      accessibilityHint="Choose a date and time for this service"
      onPress={onPress}
      className="w-full flex-row items-center justify-between gap-md rounded-lg border border-border bg-surface p-md active:bg-surface-muted"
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
        <ChevronRight size={16} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />
      </View>
    </Pressable>
  );
}

/** Compact, non-interactive summary of the chosen service ("card-elevated"). */
export function SelectedServiceCard({ service }: { service: Service }) {
  return (
    <View className="w-full flex-row items-center justify-between gap-md rounded-lg border border-border bg-surface p-md">
      <View className="flex-1 flex-row items-center gap-sm">
        <ServiceIconTile service={service} size="sm" />
        <View className="flex-1">
          <AppText variant="title-md">{service.name}</AppText>
          <AppText variant="body-sm" tone="secondary">
            {formatDuration(service.durationMinutes)}
          </AppText>
        </View>
      </View>
      <AppText variant="title-md" tabular>
        {formatNaira(service.priceKobo)}
      </AppText>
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
