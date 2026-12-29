import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { StatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { canGuestCancel } from '@/features/appointments/status';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import { formatLongDate, formatTime, salonNow } from '@/lib/time';
import type { GuestAppointment } from '@/types/domain';

interface BookingResultCardProps {
  appointment: GuestAppointment;
  cancelling: boolean;
  cancelError: string | null;
  onCancel: () => void;
}

/** Booking summary from "Find My Appointment", with a cancel link while it can still be cancelled. */
export function BookingResultCard({ appointment, cancelling, cancelError, onCancel }: BookingResultCardProps) {
  const cancellable = canGuestCancel(appointment, salonNow());
  const duration = formatDuration(appointment.endMinutes - appointment.startMinutes);
  return (
    <Card className="gap-md">
      <View className="flex-row items-start justify-between gap-sm">
        <View className="flex-1">
          <AppText variant="title-lg">{appointment.serviceName}</AppText>
          <AppText variant="body-sm" tone="secondary" tabular>
            Ref: {appointment.reference}
          </AppText>
        </View>
        <StatusBadge status={appointment.status} />
      </View>
      <View className="gap-xs">
        <AppText variant="body-md">{formatLongDate(appointment.date)}</AppText>
        <AppText variant="body-sm" tone="secondary" tabular>
          {`${formatTime(appointment.startMinutes)} · ${duration} · ${formatNaira(appointment.priceKobo)}`}
        </AppText>
      </View>
      {cancelError && (
        <AppText variant="body-sm" tone="error">
          {cancelError}
        </AppText>
      )}
      {cancellable && (
        <View className="flex-row justify-end border-t border-border pt-sm">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel appointment"
            accessibilityState={{ busy: cancelling, disabled: cancelling }}
            disabled={cancelling}
            onPress={onCancel}
            hitSlop={12}
          >
            <AppText variant="label-md" tone={cancelling ? 'muted' : 'error'}>
              {cancelling ? 'Cancelling…' : 'Cancel appointment'}
            </AppText>
          </Pressable>
        </View>
      )}
    </Card>
  );
}
