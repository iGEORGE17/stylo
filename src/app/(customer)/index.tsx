import { Bell, Calendar, Scissors } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Image, Pressable, View, type ScrollViewInstance } from 'react-native';
import { Redirect, useRouter } from 'expo-router';

import { ServiceCard } from '@/components/booking/service-card';
import { BrandMark } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Footer, Screen } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { BOOKING_WINDOW_DAYS, MAX_SERVICES_PER_BOOKING, SALON } from '@/constants/salon';
import { colors } from '@/constants/theme';
import { useAvailability } from '@/features/availability/queries';
import { useUnreadNotificationCount } from '@/features/notifications/queries';
import { summarizeOpenDays } from '@/features/availability/slots';
import { summarizeSelection } from '@/features/bookings/selection';
import { useServices } from '@/features/services/queries';
import { formatDuration } from '@/lib/duration';
import { formatNaira } from '@/lib/money';
import { addDays, salonNow } from '@/lib/time';
import { useAuthStore } from '@/stores/auth-store';
import { useBookingStore } from '@/stores/booking-store';

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const servicesY = useRef(0);
  const services = useServices();
  const today = salonNow().date;
  const availability = useAvailability(today, addDays(today, BOOKING_WINDOW_DAYS - 1));
  const selectedIds = useBookingStore((state) => state.serviceIds);
  const toggleService = useBookingStore((state) => state.toggleService);
  const selection = services.data ? summarizeSelection(selectedIds, services.data) : null;
  const atLimit = selectedIds.length >= MAX_SERVICES_PER_BOOKING;
  const openDays = availability.data ? summarizeOpenDays(availability.data.workingDays) : null;
  const signedIn = useAuthStore((state) => state.session !== null);
  const showWelcome = useAuthStore((state) => state.welcomeDone === false && state.session === null);
  const unreadCount = useUnreadNotificationCount();
  const resumeAfterSignIn = useBookingStore((state) => state.resumeAfterSignIn);
  const setResumeAfterSignIn = useBookingStore((state) => state.setResumeAfterSignIn);

  // Booking needs an account: signed-out customers sign in first, then carry on from "Pick a time".
  const goToSchedule = () => {
    if (signedIn) {
      router.navigate('/book/schedule');
      return;
    }
    setResumeAfterSignIn(true);
    router.push('/sign-in');
  };

  // Returning here signed in (sign-in, sign-up or an email link): resume a booking that was started.
  useEffect(() => {
    if (!signedIn || !resumeAfterSignIn) return;
    setResumeAfterSignIn(false);
    router.navigate('/book/schedule');
  }, [signedIn, resumeAfterSignIn, setResumeAfterSignIn, router]);

  const onServicePress = (serviceId: string) => {
    if (!selectedIds.includes(serviceId) && atLimit) {
      AccessibilityInfo.announceForAccessibility(`You can choose up to ${MAX_SERVICES_PER_BOOKING} services.`);
      return;
    }
    toggleService(serviceId);
  };

  const onBookPress = () => {
    if (selection) {
      goToSchedule();
      return;
    }
    scrollRef.current?.scrollTo({ y: servicesY.current, animated: true });
    AccessibilityInfo.announceForAccessibility('Choose one or more services to book.');
  };

  // First launch: the Stitch flow goes Splash → Login, with "Continue as guest".
  if (showWelcome) return <Redirect href="/sign-in" />;

  return (
    <Screen
      scrollRef={scrollRef}
      contentClassName="gap-xl px-page-x pb-xl"
      header={
        <View className="flex-row items-center justify-between px-page-x pb-lg pt-md">
          <Pressable
            accessibilityRole="header"
            accessibilityLabel={`${SALON.name}, ${SALON.tagline.toLowerCase()}`}
            onLongPress={() => router.push('/admin')}
            delayLongPress={800}
            className="flex-row items-center gap-sm"
          >
            <View className="h-10 w-10 items-center justify-center rounded-md bg-primary">
              <BrandMark size={20} color={colors['on-primary']} />
            </View>
            <View>
              <AppText variant="title-md" className="tracking-wider">
                {SALON.wordmark}
              </AppText>
              <AppText variant="label-sm" tone="secondary">
                {SALON.tagline}
              </AppText>
            </View>
          </Pressable>
          <View className="flex-row gap-sm">
            {signedIn ? (
              <IconButton
                icon={Bell}
                accessibilityLabel={unreadCount > 0 ? `Notifications, ${unreadCount} new` : 'Notifications'}
                dot={unreadCount > 0}
                onPress={() => router.push('/notifications')}
              />
            ) : (
              <IconButton
                icon={Calendar}
                accessibilityLabel="Find my appointment"
                onPress={() => router.push('/find-appointment')}
              />
            )}
          </View>
        </View>
      }
      footer={
        <Footer gap="md">
          {selection && (
            <View className="w-full flex-row items-center justify-between gap-sm" accessibilityLiveRegion="polite">
              <AppText variant="body-sm" tone="secondary" tabular>
                {`${selection.services.length === 1 ? '1 service' : `${selection.services.length} services`} · ${formatDuration(selection.durationMinutes)}${atLimit ? ' · the most per visit' : ''}`}
              </AppText>
              <AppText variant="title-md" tabular>
                {formatNaira(selection.priceKobo)}
              </AppText>
            </View>
          )}
          <Button label={selection ? 'Choose a time' : 'Book an appointment'} onPress={onBookPress} />
          {/* Signed-in customers have the Bookings tab instead. */}
          {!signedIn && (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Already booked? Find my appointment."
              onPress={() => router.push('/find-appointment')}
              hitSlop={8}
            >
              <AppText variant="label-md" tone="secondary">
                Already booked?{' '}
                <AppText variant="label-md" className="underline">
                  Find my appointment.
                </AppText>
              </AppText>
            </Pressable>
          )}
        </Footer>
      }
    >
      <View className="gap-lg">
        <View className="gap-sm">
          <AppText variant="display" accessibilityRole="header">
            Look good. Feel good.
          </AppText>
          <AppText variant="body-md" tone="secondary">
            Book your next grooming appointment.
          </AppText>
        </View>
        <View className="h-48 w-full overflow-hidden rounded-lg border border-border bg-surface">
          <Image
            source={SALON.heroImage}
            accessibilityLabel="Minimalist unisex hair salon and grooming studio interior"
            resizeMode="cover"
            style={{ width: '100%', height: '100%' }}
          />
        </View>
      </View>

      <View className="gap-md" onLayout={(event) => (servicesY.current = event.nativeEvent.layout.y)}>
        <View className="flex-row items-center justify-between">
          <AppText variant="title-lg" accessibilityRole="header">
            Our services
          </AppText>
          {openDays && <Badge label={openDays} tone="success" />}
        </View>
        {services.data && services.data.length > 1 && (
          <AppText variant="body-sm" tone="secondary" className="-mt-xs">
            {`Choose one or more, up to ${MAX_SERVICES_PER_BOOKING}. They're done one after another.`}
          </AppText>
        )}
        {services.isPending ? (
          <LoadingState />
        ) : services.isError ? (
          <ErrorState error={services.error} onRetry={() => services.refetch()} />
        ) : services.data.length === 0 ? (
          <EmptyState
            icon={Scissors}
            title="No services available"
            message="We're updating our menu. Please check back soon."
          />
        ) : (
          <View className="gap-sm">
            {services.data.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                selected={selectedIds.includes(service.id)}
                onPress={() => onServicePress(service.id)}
              />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}
