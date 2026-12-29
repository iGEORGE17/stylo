import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarSearch, Search } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Alert, Pressable, View, type TextInputInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';

import { BookingResultCard } from '@/components/booking/booking-result-card';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PageTitle, Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, SuccessState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { colors, ICON_STROKE } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { useCancelBooking, useFindBooking } from '@/features/bookings/queries';
import { bookingLookupSchema, type BookingLookupForm } from '@/features/bookings/schema';
import { normalizeBookingReference } from '@/lib/booking-reference';
import { useAuthStore } from '@/stores/auth-store';
import { formatLongDate, formatTime } from '@/lib/time';
import type { BookingLookup, GuestAppointment } from '@/types/domain';

export default function FindAppointmentScreen() {
  const router = useRouter();
  const signedIn = useAuthStore((state) => state.session !== null);
  const findBooking = useFindBooking();
  const cancelBooking = useCancelBooking();
  const [lookup, setLookup] = useState<BookingLookup | null>(null);
  const phoneRef = useRef<TextInputInstance>(null);

  const { control, handleSubmit } = useForm<BookingLookupForm>({
    resolver: zodResolver(bookingLookupSchema),
    mode: 'onTouched',
    defaultValues: { reference: '', phone: '' },
  });

  const onFind = handleSubmit((values) => {
    const next = { reference: normalizeBookingReference(values.reference)!, phone: values.phone };
    setLookup(next);
    cancelBooking.reset();
    findBooking.mutate(next);
  });

  const appointment = cancelBooking.data ?? findBooking.data;

  const confirmCancel = (booking: GuestAppointment) => {
    if (!lookup) return;
    Alert.alert(
      'Cancel this appointment?',
      `${booking.serviceName} on ${formatLongDate(booking.date)} at ${formatTime(booking.startMinutes)}.`,
      [
        { text: 'Keep it', style: 'cancel' },
        { text: 'Cancel appointment', style: 'destructive', onPress: () => cancelBooking.mutate(lookup) },
      ],
    );
  };

  return (
    <Screen
      header={
        <ScreenHeader
          right={
            <View
              className="h-11 w-11 items-center justify-center rounded-md border border-border bg-surface"
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              <CalendarSearch size={20} color={colors['on-surface']} strokeWidth={ICON_STROKE} />
            </View>
          }
        />
      }
    >
      <PageTitle
        title="Find your booking."
        subtitle="Enter your booking reference and phone number to view or cancel your visit."
      />

      <View className="gap-md">
        <FormTextField
          control={control}
          name="reference"
          label="Booking reference"
          placeholder="e.g. ST-7KQ4MX"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="phone"
          label="Phone number"
          prefix="+234"
          ref={phoneRef}
          placeholder="803 456 7890"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="search"
          onSubmitEditing={() => onFind()}
        />
        <Button label="Find appointment" loading={findBooking.isPending} onPress={onFind} />
      </View>

      {findBooking.isError && (
        <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
          {getErrorMessage(findBooking.error)}
        </AppText>
      )}

      {findBooking.isSuccess && (
        <View className="gap-sm">
          <AppText variant="label-md" tone="secondary" accessibilityRole="header">
            Booking result
          </AppText>
          {cancelBooking.isSuccess && (
            <SuccessState
              title="Booking cancelled successfully"
              message="Your appointment has been cancelled. You can book a new time anytime."
            />
          )}
          {appointment ? (
            <BookingResultCard
              appointment={appointment}
              cancelling={cancelBooking.isPending}
              cancelError={cancelBooking.isError ? getErrorMessage(cancelBooking.error) : null}
              onCancel={() => confirmCancel(appointment)}
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No appointment found"
              message="Check your booking reference and +234 phone number, then try again."
            />
          )}
        </View>
      )}

      {!signedIn && (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/sign-in')}
          hitSlop={8}
          className="mt-auto items-center pt-md"
        >
          <AppText variant="body-sm" tone="secondary" className="text-center">
            {'Have an account? '}
            <AppText variant="label-md">Sign in to see all your bookings.</AppText>
          </AppText>
        </Pressable>
      )}
    </Screen>
  );
}
