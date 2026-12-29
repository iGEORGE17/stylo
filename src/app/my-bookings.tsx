import { Calendar } from 'lucide-react-native';
import { Alert, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BookingResultCard } from '@/components/booking/booking-result-card';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { isActiveStatus } from '@/features/appointments/status';
import { useSignOut } from '@/features/auth/session';
import { useCancelMyBooking, useMyBookings } from '@/features/bookings/queries';
import { formatLongDate, formatTime, isPast, salonNow } from '@/lib/time';
import { useAuthStore } from '@/stores/auth-store';
import type { GuestAppointment } from '@/types/domain';

/** Not in Stitch: a signed-in customer's bookings, built from the "Find My Appointment" result card. */
export default function MyBookingsScreen() {
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const bookings = useMyBookings();
  const cancelBooking = useCancelMyBooking();
  const signOut = useSignOut();
  const now = salonNow();

  const upcoming = (bookings.data ?? [])
    .filter((booking) => isActiveStatus(booking.status) && !isPast(booking.date, booking.startMinutes, now))
    .reverse();
  const past = (bookings.data ?? []).filter((booking) => !upcoming.includes(booking));

  const confirmCancel = (booking: GuestAppointment) =>
    Alert.alert(
      'Cancel this appointment?',
      `${booking.serviceName} on ${formatLongDate(booking.date)} at ${formatTime(booking.startMinutes)}.`,
      [
        { text: 'Keep it', style: 'cancel' },
        { text: 'Cancel appointment', style: 'destructive', onPress: () => cancelBooking.mutate(booking.reference) },
      ],
    );

  const renderBooking = (booking: GuestAppointment) => (
    <BookingResultCard
      key={booking.reference}
      appointment={booking}
      cancelling={cancelBooking.isPending && cancelBooking.variables === booking.reference}
      cancelError={
        cancelBooking.isError && cancelBooking.variables === booking.reference
          ? getErrorMessage(cancelBooking.error)
          : null
      }
      onCancel={() => confirmCancel(booking)}
    />
  );

  return (
    <Screen
      header={<ScreenHeader title="My bookings" />}
      refreshControl={
        <RefreshControl
          refreshing={bookings.isRefetching}
          onRefresh={() => {
            bookings.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <Card className="flex-row items-center justify-between gap-md">
        <View className="flex-1">
          <AppText variant="title-md" numberOfLines={1}>
            {session?.profile?.fullName ?? 'Your account'}
          </AppText>
          <AppText variant="body-sm" tone="secondary" numberOfLines={1}>
            {session?.email}
          </AppText>
        </View>
        <Button
          label="Sign out"
          variant="destructive"
          loading={signOut.isPending}
          onPress={() => signOut.mutate()}
        />
      </Card>

      {bookings.isPending ? (
        <LoadingState />
      ) : bookings.isError ? (
        <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />
      ) : bookings.data.length === 0 ? (
        <EmptyState icon={Calendar} title="No bookings yet" message="Book an appointment and it will appear here.">
          <View className="mt-sm w-full">
            <Button label="Book an appointment" size="compact" onPress={() => router.dismissTo('/')} />
          </View>
        </EmptyState>
      ) : (
        <>
          {upcoming.length > 0 && (
            <View className="gap-sm">
              <AppText variant="title-lg" accessibilityRole="header">
                Upcoming
              </AppText>
              {upcoming.map(renderBooking)}
            </View>
          )}
          {past.length > 0 && (
            <View className="gap-sm">
              <AppText variant="title-lg" accessibilityRole="header">
                Past and cancelled
              </AppText>
              {past.map(renderBooking)}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
