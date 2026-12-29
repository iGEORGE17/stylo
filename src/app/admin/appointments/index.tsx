import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppointmentListItem } from '@/components/admin/appointment-list-item';
import { FilterChips } from '@/components/admin/filter-chips';
import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { PageTitle, Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors } from '@/constants/theme';
import { useAppointments } from '@/features/appointments/queries';
import { STATUS_LABEL } from '@/features/appointments/status';
import { addDays, formatLongDate, formatShortDate, isDateKey, salonNow } from '@/lib/time';
import { APPOINTMENT_STATUSES, type AppointmentStatus } from '@/types/domain';

type Filter = 'all' | AppointmentStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const twoDigits = (count: number) => String(count).padStart(2, '0');

const isStatus = (value: string | undefined): value is AppointmentStatus =>
  APPOINTMENT_STATUSES.includes(value as AppointmentStatus);

/** Stitch "7. Appointments Dashboard": every booking for a day, opened from the Bookings tab. */
export default function AppointmentsScreen() {
  const router = useRouter();
  const today = salonNow().date;
  // `?date=YYYY-MM-DD&filter=cancelled` open a given day and status.
  const params = useLocalSearchParams<{ date?: string; filter?: string }>();
  const [date, setDate] = useState(params.date && isDateKey(params.date) ? params.date : today);
  const [filter, setFilter] = useState<Filter>(isStatus(params.filter) ? params.filter : 'all');
  const appointments = useAppointments(date);
  const isToday = date === today;

  const all = appointments.data ?? [];
  const visible = filter === 'all' ? all : all.filter((appointment) => appointment.status === filter);
  const stats = [
    { label: isToday ? 'Today' : 'Booked', value: all.filter((a) => a.status !== 'cancelled').length },
    { label: 'Pending', value: all.filter((a) => a.status === 'pending').length },
    { label: 'Completed', value: all.filter((a) => a.status === 'completed').length },
  ];

  return (
    <Screen
      header={<ScreenHeader />}
      contentClassName="gap-lg px-page-x pb-lg"
      refreshControl={
        <RefreshControl
          refreshing={appointments.isRefetching}
          onRefresh={() => {
            appointments.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <PageTitle
        eyebrow="STYLO ADMIN"
        title="Appointments"
        subtitle={isToday ? "Here's what's happening today." : `Bookings for ${formatShortDate(date)}.`}
      />

      <View className="flex-row gap-sm">
        {stats.map((stat) => (
          <Card key={stat.label} className="flex-1 gap-xs" accessible accessibilityLabel={`${stat.label}: ${stat.value}`}>
            <AppText variant="label-sm" tone="secondary">
              {stat.label}
            </AppText>
            <AppText variant="headline-lg" tabular>
              {appointments.isPending ? '–' : twoDigits(stat.value)}
            </AppText>
          </Card>
        ))}
      </View>

      <View className="gap-sm">
        <View className="flex-row items-center justify-between gap-sm">
          <AppText variant="title-lg" accessibilityRole="header" className="flex-1">
            {formatLongDate(date)}
          </AppText>
          <View className="flex-row">
            <IconButton
              icon={ChevronLeft}
              variant="ghost"
              iconSize={20}
              accessibilityLabel="Previous day"
              onPress={() => setDate(addDays(date, -1))}
            />
            <IconButton
              icon={ChevronRight}
              variant="ghost"
              iconSize={20}
              accessibilityLabel="Next day"
              onPress={() => setDate(addDays(date, 1))}
            />
          </View>
        </View>
        <FilterChips options={FILTERS} value={filter} onChange={setFilter} accessibilityLabel="Filter appointments" />
      </View>

      {appointments.isPending ? (
        <LoadingState />
      ) : appointments.isError ? (
        <ErrorState error={appointments.error} onRetry={() => appointments.refetch()} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={
            filter === 'all'
              ? isToday
                ? 'No appointments today'
                : 'No appointments on this date'
              : `No ${STATUS_LABEL[filter].toLowerCase()} appointments`
          }
          message="Your schedule is clear for this date. New bookings will appear here."
        />
      ) : (
        <View className="gap-sm">
          {visible.map((appointment) => (
            <AppointmentListItem
              key={appointment.id}
              appointment={appointment}
              onPress={() => router.push(`/admin/appointments/${appointment.id}`)}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}
