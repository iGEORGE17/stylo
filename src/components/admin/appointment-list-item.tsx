import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { StatusBadge } from '@/components/ui/badge';
import { colors, ICON_STROKE } from '@/constants/theme';
import { STATUS_LABEL } from '@/features/appointments/status';
import { formatTime } from '@/lib/time';
import type { Appointment } from '@/types/domain';

export function InitialsAvatar({ name, size = 'md' }: { name: string; size?: 'md' | 'lg' }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
  return (
    <View
      className={`items-center justify-center rounded-full border border-border bg-background ${size === 'lg' ? 'h-11 w-11' : 'h-10 w-10'}`}
      importantForAccessibility="no"
      accessibilityElementsHidden
    >
      <AppText variant="title-md">{initials}</AppText>
    </View>
  );
}

export function AppointmentListItem({ appointment, onPress }: { appointment: Appointment; onPress: () => void }) {
  const summary = `${appointment.serviceName} · ${formatTime(appointment.startMinutes)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${appointment.customerName}, ${summary}, ${STATUS_LABEL[appointment.status]}`}
      onPress={onPress}
      className="w-full flex-row items-center justify-between gap-sm rounded-lg border border-border bg-surface p-md active:bg-surface-muted"
    >
      <View className="flex-1 flex-row items-center gap-sm">
        <InitialsAvatar name={appointment.customerName} />
        <View className="flex-1">
          <AppText variant="title-md" numberOfLines={1}>
            {appointment.customerName}
          </AppText>
          <AppText variant="body-sm" tone="secondary" tabular>
            {summary}
          </AppText>
        </View>
      </View>
      <View className="flex-row items-center gap-sm">
        <StatusBadge status={appointment.status} />
        <ChevronRight size={16} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />
      </View>
    </Pressable>
  );
}
