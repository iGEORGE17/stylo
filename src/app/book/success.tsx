import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DetailRow } from '@/components/ui/detail-row';
import { Footer, Screen } from '@/components/ui/screen';
import { SALON } from '@/constants/salon';
import { colors } from '@/constants/theme';
import { formatNaira } from '@/lib/money';
import { formatLongDate, formatTime } from '@/lib/time';
import { useBookingStore } from '@/stores/booking-store';

export default function SuccessScreen() {
  const router = useRouter();
  const receipt = useBookingStore((state) => state.lastBooking);
  const reset = useBookingStore((state) => state.reset);

  if (!receipt) return <Redirect href="/" />;

  return (
    <Screen
      contentClassName="grow justify-center gap-xl px-page-x py-lg"
      footer={
        <Footer bordered={false}>
          <Button
            label="Back to home"
            onPress={() => {
              reset();
              router.dismissTo('/');
            }}
          />
          <AppText variant="body-sm" tone="secondary" className="text-center">
            Save your booking reference to check or cancel anytime.
          </AppText>
        </Footer>
      }
    >
      <View className="items-center gap-md">
        <View className="h-16 w-16 items-center justify-center rounded-full border border-olive-accent/30 bg-olive-tint">
          <Check size={28} color={colors['on-olive-tint']} strokeWidth={2} />
        </View>
        <View className="items-center gap-xs">
          <AppText variant="display" accessibilityRole="header" className="text-center">
            {"You're booked!"}
          </AppText>
          <AppText variant="body-md" tone="secondary" className="max-w-[280px] text-center">
            Your appointment request has been received. We look forward to seeing you.
          </AppText>
        </View>
      </View>

      <Card className="gap-md p-lg">
        <View className="flex-row items-center justify-between border-b border-border pb-md">
          <AppText variant="label-sm" tone="secondary" className="uppercase">
            Booking reference
          </AppText>
          <AppText variant="title-lg" tabular selectable accessibilityLabel={`Booking reference ${receipt.reference.split('').join(' ')}`}>
            {receipt.reference}
          </AppText>
        </View>
        <View className="gap-sm">
          <DetailRow label="Service" value={receipt.serviceName} />
          <DetailRow label="Date" value={formatLongDate(receipt.date)} />
          <DetailRow label="Time" value={formatTime(receipt.startMinutes)} tabular />
          <DetailRow label="Location" value={SALON.address} />
        </View>
        <View className="flex-row items-center justify-between border-t border-border pt-md">
          <AppText variant="body-md" tone="secondary">
            Amount to pay
          </AppText>
          <AppText variant="headline-md" tabular>
            {formatNaira(receipt.priceKobo)}
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}
