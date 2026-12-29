import { Clock } from 'lucide-react-native';
import { RefreshControl, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { DateStrip } from '@/components/booking/date-strip';
import { SelectedServicesCard } from '@/components/booking/service-card';
import { TimeSlotGrid } from '@/components/booking/time-slot-grid';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Footer, PageTitle, Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { BOOKING_WINDOW_DAYS } from '@/constants/salon';
import { colors } from '@/constants/theme';
import { useAvailability } from '@/features/availability/queries';
import { generateTimeSlots, isDayClosed, summarizeOpenDays } from '@/features/availability/slots';
import { summarizeSelection } from '@/features/bookings/selection';
import { useServices } from '@/features/services/queries';
import { addDays, dateRange, formatMonthYear, salonNow } from '@/lib/time';
import { useBookingStore } from '@/stores/booking-store';

export default function ScheduleScreen() {
  const router = useRouter();
  const services = useServices();
  const now = salonNow();
  const lastDay = addDays(now.date, BOOKING_WINDOW_DAYS - 1);
  const availability = useAvailability(now.date, lastDay);
  const { serviceIds, date: storedDate, startMinutes: storedTime, selectDate, selectTime } = useBookingStore();

  const selection = services.data ? summarizeSelection(serviceIds, services.data) : null;
  if (serviceIds.length === 0 || (services.isSuccess && !selection)) return <Redirect href="/" />;

  const header = <ScreenHeader right={<Badge label="Step 1 of 2" tone="outline" />} />;
  if (!selection || availability.isPending) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (availability.isError) {
    return (
      <Screen header={header}>
        <ErrorState error={availability.error} onRetry={() => availability.refetch()} />
      </Screen>
    );
  }

  const { workingDays, busy } = availability.data;
  const dates = dateRange(now.date, BOOKING_WINDOW_DAYS);
  const closed = (date: string) => isDayClosed(date, workingDays, busy);
  const slotsFor = (date: string) =>
    generateTimeSlots({ date, durationMinutes: selection.durationMinutes, workingDays, busy, now });
  const date =
    storedDate && dates.includes(storedDate) && !closed(storedDate)
      ? storedDate
      : (dates.find((candidate) => slotsFor(candidate).some((slot) => slot.available)) ??
        dates.find((candidate) => !closed(candidate)) ??
        null);
  const slots = date ? slotsFor(date) : [];
  const hasAvailableSlot = slots.some((slot) => slot.available);
  const selectedTime = slots.some((slot) => slot.available && slot.startMinutes === storedTime)
    ? storedTime
    : null;
  const openDays = summarizeOpenDays(workingDays);

  return (
    <Screen
      header={header}
      refreshControl={
        <RefreshControl
          refreshing={availability.isRefetching}
          onRefresh={() => {
            availability.refetch();
          }}
          tintColor={colors.primary}
        />
      }
      footer={
        <Footer gap="md">
          <Button
            label="Continue"
            disabled={selectedTime === null}
            accessibilityHint={selectedTime === null ? 'Choose a time first' : undefined}
            onPress={() => router.push('/book/details')}
          />
        </Footer>
      }
    >
      <PageTitle title="Pick a time." subtitle="Choose when you'd like to visit." />
      <SelectedServicesCard selection={selection} />

      <View className="gap-sm">
        <View className="flex-row items-center justify-between">
          <AppText variant="title-lg" accessibilityRole="header">
            {formatMonthYear(date ?? now.date)}
          </AppText>
          {openDays && <Badge label={openDays} tone="success" />}
        </View>
        <DateStrip dates={dates} selected={date} isClosed={closed} onSelect={selectDate} />
      </View>

      {hasAvailableSlot && date ? (
        <TimeSlotGrid
          slots={slots}
          selected={selectedTime}
          onSelect={(startMinutes) => {
            selectDate(date);
            selectTime(startMinutes);
          }}
        />
      ) : (
        <EmptyState
          icon={Clock}
          title="No available time slots"
          message="This day is fully booked or closed. Pick another date above."
        />
      )}
    </Screen>
  );
}
