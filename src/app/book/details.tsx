import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { Alert, View, type TextInputInstance } from 'react-native';
import { useForm } from 'react-hook-form';
import { Redirect, useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DetailRow } from '@/components/ui/detail-row';
import { Footer, PageTitle, Screen, ScreenHeader } from '@/components/ui/screen';
import { LoadingState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { SALON } from '@/constants/salon';
import { getErrorMessage, isAppError } from '@/data/errors';
import { useCreateBooking } from '@/features/bookings/queries';
import { customerDetailsSchema, NOTES_MAX_LENGTH, type CustomerDetails } from '@/features/bookings/schema';
import { summarizeSelection } from '@/features/bookings/selection';
import { useServices } from '@/features/services/queries';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import { normalizeNigerianPhone, toNationalInput } from '@/lib/phone';
import { formatShortDate, formatTime } from '@/lib/time';
import { useAuthStore } from '@/stores/auth-store';
import { useBookingStore } from '@/stores/booking-store';

export default function DetailsScreen() {
  const router = useRouter();
  const services = useServices();
  const booking = useBookingStore();
  const profile = useAuthStore((state) => state.session?.profile);
  const createBooking = useCreateBooking();
  const submitting = useRef(false);
  const phoneRef = useRef<TextInputInstance>(null);
  const notesRef = useRef<TextInputInstance>(null);

  const { control, handleSubmit, subscribe } = useForm<CustomerDetails>({
    resolver: zodResolver(customerDetailsSchema),
    mode: 'onTouched',
    // A signed-in customer's saved details fill whatever they have not typed yet.
    defaultValues: {
      customerName: booking.customerName || profile?.fullName || '',
      customerPhone: booking.customerPhone || (profile?.phone ? toNationalInput(profile.phone) : ''),
      notes: booking.notes,
    },
  });

  // Keep what the customer typed if they go back to change the time.
  const updateCustomer = booking.updateCustomer;
  useEffect(
    () => subscribe({ formState: { values: true }, callback: ({ values }) => updateCustomer(values) }),
    [subscribe, updateCustomer],
  );

  const selection = services.data ? summarizeSelection(booking.serviceIds, services.data) : null;
  const { date, startMinutes } = booking;
  if (booking.serviceIds.length === 0 || date === null || startMinutes === null) {
    return <Redirect href="/book/schedule" />;
  }

  const header = <ScreenHeader right={<Badge label="Step 2 of 2" tone="outline" />} />;
  if (!selection) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }

  const submit = async (values: CustomerDetails) => {
    try {
      const receipt = await createBooking.mutateAsync({
        serviceIds: selection.services.map((service) => service.id),
        date,
        startMinutes,
        customerName: values.customerName.trim(),
        customerPhone: normalizeNigerianPhone(values.customerPhone)!,
        notes: values.notes.trim() || null,
      });
      booking.completeBooking(receipt);
      router.dismissAll();
      router.push('/book/success');
    } catch (error) {
      if (isAppError(error, 'SLOT_UNAVAILABLE')) {
        booking.selectTime(null);
        Alert.alert('Time no longer available', getErrorMessage(error), [
          { text: 'Pick another time', onPress: () => router.back() },
        ]);
      }
    }
  };

  // Guards against a second tap before the first request's pending state renders.
  const onConfirm = async () => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await handleSubmit(submit)();
    } finally {
      submitting.current = false;
    }
  };

  const showInlineError = createBooking.isError && !isAppError(createBooking.error, 'SLOT_UNAVAILABLE');

  return (
    <Screen
      header={header}
      footer={
        <Footer>
          {showInlineError && (
            <AppText variant="body-sm" tone="error" className="text-center" accessibilityLiveRegion="polite">
              {getErrorMessage(createBooking.error)}
            </AppText>
          )}
          <Button label="Confirm appointment" loading={createBooking.isPending} onPress={onConfirm} />
          <AppText variant="body-sm" tone="secondary" className="text-center">
            No payment required to book.
          </AppText>
        </Footer>
      }
    >
      <PageTitle title="Almost there." subtitle="Tell us a little about yourself." />

      <View className="gap-md">
        <FormTextField
          control={control}
          name="customerName"
          label="Full name"
          placeholder="e.g. Tunde Adebayo"
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="customerPhone"
          label="Phone number"
          prefix="+234"
          ref={phoneRef}
          placeholder="803 456 7890"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="next"
          onSubmitEditing={() => notesRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="notes"
          label="Notes"
          optional
          ref={notesRef}
          multiline
          maxLength={NOTES_MAX_LENGTH}
          placeholder="Any styling preferences..."
        />
      </View>

      <Card className="gap-sm">
        <DetailRow
          label={selection.services.length === 1 ? 'Service' : 'Services'}
          value={`${selection.name} (${formatDuration(selection.durationMinutes)})`}
          labelVariant="body-sm"
        />
        <DetailRow
          label="Date & time"
          value={`${formatShortDate(date)} · ${formatTime(startMinutes)}`}
          labelVariant="body-sm"
          tabular
        />
        <DetailRow label="Payment method" value={SALON.paymentMethod} labelVariant="body-sm" />
        <View className="mt-xs flex-row items-center justify-between border-t border-border pt-sm">
          <AppText variant="title-md">Total</AppText>
          <AppText variant="headline-md" tabular>
            {formatNaira(selection.priceKobo)}
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}
