import { Ban, Clock, Plus, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import { InitialsAvatar } from '@/components/admin/appointment-list-item';
import { AppText } from '@/components/ui/app-text';
import { Badge, StatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { colors, ICON_STROKE } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { useAppointments, useUpdateAppointmentStatus } from '@/features/appointments/queries';
import { canTransition, STATUS_LABEL } from '@/features/appointments/status';
import { openingToday, summarizeToday } from '@/features/appointments/today';
import { useBlockedSlots, useWorkingDays } from '@/features/availability/queries';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import { formatTime, formatWeekdayDate, salonNow } from '@/lib/time';
import type { Appointment, AppointmentStatus } from '@/types/domain';

const twoDigits = (count: number) => String(count).padStart(2, '0');

function greeting(minutes: number): string {
  if (minutes < 12 * 60) return 'Good morning.';
  if (minutes < 17 * 60) return 'Good afternoon.';
  return 'Good evening.';
}


/** Stitch "Admin Dashboard — Blended": today at a glance, on the Bookings tab. */
export default function AdminBookingsDashboard() {
  const router = useRouter();
  const now = salonNow();
  const appointments = useAppointments(now.date);
  const workingDays = useWorkingDays();
  const blockedSlots = useBlockedSlots(now.date);
  const updateStatus = useUpdateAppointmentStatus();

  const summary = appointments.data ? summarizeToday(appointments.data, now) : null;
  const opening =
    workingDays.data && blockedSlots.data ? openingToday(now, workingDays.data, blockedSlots.data) : null;

  const openAppointment = (id: string) => router.push(`/admin/appointments/${id}`);
  const openList = (filter?: AppointmentStatus) =>
    router.push({ pathname: '/admin/appointments', params: filter ? { filter } : {} });

  const subtitle = !opening
    ? formatWeekdayDate(now.date)
    : opening.open
      ? `${formatWeekdayDate(now.date)} · Open ${formatTime(opening.openMinutes)} – ${formatTime(opening.closeMinutes)}`
      : `${formatWeekdayDate(now.date)} · Closed`;

  return (
    <Screen
      contentClassName="gap-lg px-page-x pb-lg pt-md"
      refreshControl={
        <RefreshControl
          refreshing={appointments.isRefetching}
          onRefresh={() => {
            appointments.refetch();
            workingDays.refetch();
            blockedSlots.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View className="gap-xs">
        <View className="flex-row items-center justify-between gap-sm">
          <AppText variant="label-sm" tone="success" className="tracking-wider">
            STYLO ADMIN
          </AppText>
          {opening && (
            <Badge label={opening.open ? 'Open today' : 'Closed today'} tone={opening.open ? 'success' : 'muted'} />
          )}
        </View>
        <AppText variant="display" accessibilityRole="header">
          {greeting(now.minutes)}
        </AppText>
        <AppText variant="body-md" tone="secondary">
          {subtitle}
        </AppText>
      </View>

      {appointments.isPending ? (
        <LoadingState />
      ) : appointments.isError || !summary ? (
        <ErrorState error={appointments.error} onRetry={() => appointments.refetch()} />
      ) : (
        <>
          <View className="gap-sm">
            <View className="flex-row gap-sm">
              <View
                className="flex-1 justify-between gap-md rounded-lg bg-primary p-md"
                accessible
                accessibilityLabel={`Today's bookings: ${summary.booked}, ${summary.pending} pending`}
              >
                <AppText variant="label-sm" tone="inverse" className="opacity-80">
                  {"Today's bookings"}
                </AppText>
                <View className="flex-row items-center justify-between">
                  <AppText variant="display" tone="inverse" tabular>
                    {twoDigits(summary.booked)}
                  </AppText>
                  <AppText variant="label-sm" tone="inverse" className="opacity-80">
                    {summary.pending} pending
                  </AppText>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  summary.nextArrival
                    ? `Next arrival: ${formatTime(summary.nextArrival.startMinutes)}, ${summary.nextArrival.customerName}`
                    : 'Next arrival: none today'
                }
                disabled={!summary.nextArrival}
                onPress={() => summary.nextArrival && openAppointment(summary.nextArrival.id)}
                className="flex-1 justify-between gap-md rounded-lg border border-border bg-surface p-md active:bg-surface-muted"
              >
                <AppText variant="label-sm" tone="secondary">
                  Next arrival
                </AppText>
                <View className="gap-xs">
                  <AppText variant="headline-md" tabular>
                    {summary.nextArrival ? formatTime(summary.nextArrival.startMinutes) : '—'}
                  </AppText>
                  <AppText variant="body-sm" tone="secondary" numberOfLines={1}>
                    {summary.nextArrival ? summary.nextArrival.customerName : 'None today'}
                  </AppText>
                </View>
              </Pressable>
            </View>

            <View className="flex-row gap-sm">
              {(
                [
                  ['Confirmed', summary.confirmed, 'confirmed'],
                  ['Pending', summary.pending, 'pending'],
                  ['Cancelled', summary.cancelled, 'cancelled'],
                ] as const
              ).map(([label, value, status]) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} today: ${value}`}
                  accessibilityHint="Opens today's bookings with this status"
                  onPress={() => openList(status)}
                  className="flex-1 gap-xs rounded-lg border border-border bg-surface px-md py-sm active:bg-surface-muted"
                >
                  <AppText variant="label-sm" tone="secondary">
                    {label}
                  </AppText>
                  <AppText variant="headline-md" tabular>
                    {twoDigits(value)}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>

          <View className="flex-row gap-sm">
            <ActionPill icon={Ban} label="Block time" onPress={() => router.push('/admin/blocked')} />
            <ActionPill icon={Plus} label="New service" onPress={() => router.push('/admin/services/new')} />
            <ActionPill icon={Clock} label="Hours" onPress={() => router.navigate('/admin/hours')} />
          </View>

          <View className="gap-sm">
            <SectionHeader
              title="Up next"
              right={
                summary.upNext ? (
                  <AppText variant="label-sm" tone="secondary" tabular>
                    {summary.upNext.startMinutes <= now.minutes
                      ? 'Now'
                      : formatTime(summary.upNext.startMinutes)}
                  </AppText>
                ) : null
              }
            />
            {summary.upNext ? (
              <UpNextCard
                appointment={summary.upNext}
                updating={updateStatus.isPending && updateStatus.variables?.id === summary.upNext.id}
                error={
                  updateStatus.isError && updateStatus.variables?.id === summary.upNext.id
                    ? getErrorMessage(updateStatus.error)
                    : null
                }
                onChangeStatus={(status) => updateStatus.mutate({ id: summary.upNext!.id, status })}
                onViewDetails={() => openAppointment(summary.upNext!.id)}
              />
            ) : (
              <QuietCard message="No more appointments today." />
            )}
          </View>

          <View className="gap-sm">
            <SectionHeader title="Today's lineup" linkLabel="View all" onLinkPress={() => openList()} />
            {summary.lineup.length === 0 ? (
              <QuietCard message={summary.upNext ? 'Nothing else booked today.' : 'Nothing left today.'} />
            ) : (
              <RowList appointments={summary.lineup} onPress={openAppointment} />
            )}
          </View>

          {summary.completedToday.length > 0 && (
            <View className="gap-sm">
              <SectionHeader
                title="Completed today"
                linkLabel="See all"
                onLinkPress={() => openList('completed')}
              />
              <RowList appointments={summary.completedToday} onPress={openAppointment} />
            </View>
          )}

          {summary.cancelledToday.length > 0 && (
            <View className="gap-sm">
              <SectionHeader
                title="Cancelled today"
                linkLabel="See all"
                onLinkPress={() => openList('cancelled')}
              />
              <RowList appointments={summary.cancelledToday} onPress={openAppointment} />
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function SectionHeader({
  title,
  right,
  linkLabel,
  onLinkPress,
}: {
  title: string;
  right?: React.ReactNode;
  linkLabel?: string;
  onLinkPress?: () => void;
}) {
  return (
    <View className="flex-row items-center justify-between gap-sm">
      <AppText variant="title-lg" accessibilityRole="header">
        {title}
      </AppText>
      {right}
      {linkLabel && onLinkPress && (
        <Pressable accessibilityRole="link" accessibilityLabel={`${linkLabel}: ${title}`} onPress={onLinkPress} hitSlop={8}>
          <AppText variant="label-md" tone="secondary">
            {linkLabel}
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

function QuietCard({ message }: { message: string }) {
  return (
    <Card>
      <AppText variant="body-sm" tone="secondary">
        {message}
      </AppText>
    </Card>
  );
}

function ActionPill({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 flex-1 flex-row items-center justify-center gap-xs rounded-md border border-border bg-surface active:bg-surface-muted"
    >
      <Icon size={16} color={colors['on-surface']} strokeWidth={ICON_STROKE} />
      <AppText variant="label-sm" numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

function UpNextCard({
  appointment,
  updating,
  error,
  onChangeStatus,
  onViewDetails,
}: {
  appointment: Appointment;
  updating: boolean;
  error: string | null;
  onChangeStatus: (status: AppointmentStatus) => void;
  onViewDetails: () => void;
}) {
  // The design's primary action is Confirm; a confirmed appointment moves on to Completed.
  const next: { status: AppointmentStatus; label: string } | null = canTransition(appointment.status, 'confirmed')
    ? { status: 'confirmed', label: 'Confirm' }
    : canTransition(appointment.status, 'completed')
      ? { status: 'completed', label: 'Mark completed' }
      : null;
  const details = `${appointment.serviceName} · ${formatDuration(appointment.endMinutes - appointment.startMinutes)} · ${formatNaira(appointment.priceKobo)}`;

  return (
    <Card className="gap-md">
      <View className="flex-row items-center justify-between gap-sm">
        <View className="flex-1 flex-row items-center gap-sm">
          <InitialsAvatar name={appointment.customerName} />
          <View className="flex-1">
            <AppText variant="title-md" numberOfLines={1}>
              {appointment.customerName}
            </AppText>
            <AppText variant="body-sm" tone="secondary" tabular>
              {details}
            </AppText>
          </View>
        </View>
        <StatusBadge status={appointment.status} />
      </View>
      <View className="flex-row gap-sm">
        {next && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${next.label} ${appointment.customerName}'s appointment`}
            accessibilityState={{ disabled: updating, busy: updating }}
            disabled={updating}
            onPress={() => onChangeStatus(next.status)}
            className="h-11 flex-1 items-center justify-center rounded-md bg-primary active:opacity-90"
          >
            {updating ? (
              <ActivityIndicator color={colors['on-primary']} />
            ) : (
              <AppText variant="label-md" tone="inverse">
                {next.label}
              </AppText>
            )}
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View details for ${appointment.customerName}`}
          onPress={onViewDetails}
          className="h-11 flex-1 items-center justify-center rounded-md border border-border bg-background active:bg-surface-muted"
        >
          <AppText variant="label-md">View details</AppText>
        </Pressable>
      </View>
      {error && (
        <AppText variant="body-sm" tone="error">
          {error}
        </AppText>
      )}
    </Card>
  );
}

function RowList({ appointments, onPress }: { appointments: Appointment[]; onPress: (id: string) => void }) {
  return (
    <View className="overflow-hidden rounded-lg border border-border bg-surface">
      {appointments.map((appointment, index) => {
        const summary = `${formatTime(appointment.startMinutes)} · ${appointment.serviceName}`;
        return (
          <Pressable
            key={appointment.id}
            accessibilityRole="button"
            accessibilityLabel={`${appointment.customerName}, ${summary}, ${STATUS_LABEL[appointment.status]}`}
            onPress={() => onPress(appointment.id)}
            className={`flex-row items-center justify-between gap-sm p-md active:bg-surface-muted ${index > 0 ? 'border-t border-border' : ''}`}
          >
            <View className="flex-1 gap-xs">
              <AppText variant="title-md" numberOfLines={1}>
                {appointment.customerName}
              </AppText>
              <AppText variant="body-sm" tone="secondary" tabular>
                {summary}
              </AppText>
            </View>
            <StatusBadge status={appointment.status} />
          </Pressable>
        );
      })}
    </View>
  );
}
