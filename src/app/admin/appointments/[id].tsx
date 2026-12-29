import { CalendarX, MessageCircle, Phone, type LucideIcon } from 'lucide-react-native';
import { Alert, Linking, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { InitialsAvatar } from '@/components/admin/appointment-list-item';
import { AppText } from '@/components/ui/app-text';
import { StatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DetailRow } from '@/components/ui/detail-row';
import { Footer, Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors, ICON_STROKE } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { useAppointment, useUpdateAppointmentStatus } from '@/features/appointments/queries';
import { canTransition } from '@/features/appointments/status';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import { formatPhone, telUrl, whatsAppUrl } from '@/lib/phone';
import { formatLongDate, formatTime } from '@/lib/time';
import type { Appointment, AppointmentStatus } from '@/types/domain';

export default function AppointmentDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const appointment = useAppointment(id);
  const updateStatus = useUpdateAppointmentStatus();
  const header = <ScreenHeader title="Appointment details" />;

  if (appointment.isPending) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (appointment.isError) {
    return (
      <Screen header={header}>
        <ErrorState error={appointment.error} onRetry={() => appointment.refetch()} />
      </Screen>
    );
  }
  if (!appointment.data) {
    return (
      <Screen header={header}>
        <EmptyState icon={CalendarX} title="Appointment not found" message="It may have been removed." />
      </Screen>
    );
  }

  const data = appointment.data;
  const setStatus = (status: AppointmentStatus) => {
    if (!updateStatus.isPending) updateStatus.mutate({ id: data.id, status });
  };
  const confirmCancel = () =>
    Alert.alert('Cancel this appointment?', `${data.customerName} · ${data.serviceName} at ${formatTime(data.startMinutes)}.`, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Cancel appointment', style: 'destructive', onPress: () => setStatus('cancelled') },
    ]);

  const pendingStatus = updateStatus.isPending ? updateStatus.variables?.status : undefined;
  const canConfirm = canTransition(data.status, 'confirmed');
  const canComplete = canTransition(data.status, 'completed');
  const canCancel = canTransition(data.status, 'cancelled');

  return (
    <Screen
      header={header}
      contentClassName="gap-md px-page-x pb-lg"
      footer={
        (canConfirm || canComplete || canCancel) && (
          <Footer>
            {updateStatus.isError && (
              <AppText variant="body-sm" tone="error" className="text-center">
                {getErrorMessage(updateStatus.error)}
              </AppText>
            )}
            {canConfirm && (
              <Button
                label="Confirm appointment"
                loading={pendingStatus === 'confirmed'}
                disabled={updateStatus.isPending}
                onPress={() => setStatus('confirmed')}
              />
            )}
            {canComplete && (
              <Button
                label="Mark as completed"
                variant="secondary"
                loading={pendingStatus === 'completed'}
                disabled={updateStatus.isPending}
                onPress={() => setStatus('completed')}
              />
            )}
            {canCancel && (
              <Button
                label="Cancel appointment"
                variant="destructive"
                loading={pendingStatus === 'cancelled'}
                disabled={updateStatus.isPending}
                onPress={confirmCancel}
              />
            )}
          </Footer>
        )
      }
    >
      <Card className="flex-row items-center justify-between">
        <View>
          <AppText variant="label-sm" tone="secondary">
            Reference
          </AppText>
          <AppText variant="title-lg" tabular selectable>
            {data.reference}
          </AppText>
        </View>
        <StatusBadge status={data.status} />
      </Card>

      <CustomerCard appointment={data} />

      <Card className="gap-sm">
        <AppText variant="label-sm" tone="secondary" className="border-b border-border pb-xs uppercase">
          Appointment
        </AppText>
        <DetailRow label="Service" value={data.serviceName} />
        <DetailRow label="Date" value={formatLongDate(data.date)} />
        <DetailRow label="Time" value={formatTime(data.startMinutes)} tabular />
        <DetailRow label="Duration" value={formatDuration(data.endMinutes - data.startMinutes)} />
        <DetailRow
          label="Price"
          value={formatNaira(data.priceKobo)}
          valueVariant="title-md"
          tabular
          className="border-t border-border pt-xs"
        />
        {data.notes && (
          <View className="mt-xs gap-xs border-t border-border pt-sm">
            <AppText variant="label-sm" tone="secondary">
              Customer notes
            </AppText>
            <AppText variant="body-sm">{data.notes}</AppText>
          </View>
        )}
      </Card>
    </Screen>
  );
}

function CustomerCard({ appointment }: { appointment: Appointment }) {
  const open = (url: string, app: string) =>
    Linking.openURL(url).catch(() => Alert.alert(`Could not open ${app}`, `Please contact ${formatPhone(appointment.customerPhone)} directly.`));
  return (
    <Card className="gap-md">
      <AppText variant="label-sm" tone="secondary" className="uppercase">
        Customer
      </AppText>
      <View className="flex-row items-center gap-md">
        <InitialsAvatar name={appointment.customerName} size="lg" />
        <View className="flex-1">
          <AppText variant="title-md">{appointment.customerName}</AppText>
          <AppText variant="body-sm" tone="secondary" tabular selectable>
            {formatPhone(appointment.customerPhone)}
          </AppText>
        </View>
      </View>
      <View className="flex-row gap-sm pt-xs">
        <ContactButton icon={Phone} label="Call" onPress={() => open(telUrl(appointment.customerPhone), 'the phone app')} />
        <ContactButton
          icon={MessageCircle}
          label="WhatsApp"
          onPress={() => open(whatsAppUrl(appointment.customerPhone), 'WhatsApp')}
        />
      </View>
    </Card>
  );
}

function ContactButton({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 flex-1 flex-row items-center justify-center gap-sm rounded-md border border-border bg-background active:bg-surface-muted"
    >
      <Icon size={16} color={colors['on-surface']} strokeWidth={ICON_STROKE} />
      <AppText variant="label-md">{label}</AppText>
    </Pressable>
  );
}
