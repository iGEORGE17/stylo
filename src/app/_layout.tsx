import '../global.css';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import { Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { StartupSplash } from '@/components/startup-splash';
import { colors } from '@/constants/theme';
import { useAuthSessionSync } from '@/features/auth/session';
import { useAuthStore } from '@/stores/auth-store';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = { anchor: '(customer)' };

/** Long enough to read the splash, short enough not to feel like a wait. */
const MIN_SPLASH_MS = 900;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 10_000 },
    mutations: { retry: false },
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_600SemiBold,
    Manrope_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  useAuthSessionSync();
  const fontsReady = fontsLoaded || fontError !== null;
  const startupReady = useAuthStore((state) => state.status !== 'loading' && state.welcomeDone !== null);
  const signedIn = useAuthStore((state) => state.session !== null);
  const isAdmin = useAuthStore((state) => state.session?.isAdmin === true);
  const [minimumElapsed, setMinimumElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinimumElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  // The native splash covers the wait for fonts, then hands over to the identical in-app splash.
  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync();
  }, [fontsReady]);

  if (!fontsReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      {startupReady && minimumElapsed ? (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          {/* The admin's app is the admin tabs; everyone else gets the customer side. */}
          <Stack.Protected guard={!isAdmin} redirectTo="admin">
            <Stack.Screen name="(customer)" />
            <Stack.Screen name="find-appointment" />
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="sign-in" />
              <Stack.Screen name="sign-up" />
            </Stack.Protected>
            {/* Booking needs an account; guests can still browse services and look up a booking. */}
            <Stack.Protected guard={signedIn} redirectTo="sign-in">
              <Stack.Screen name="notifications" />
              <Stack.Screen name="book/schedule" />
              <Stack.Screen name="book/details" />
              <Stack.Screen name="book/success" />
            </Stack.Protected>
          </Stack.Protected>
          <Stack.Screen name="admin" />
        </Stack>
      ) : (
        <StartupSplash />
      )}
    </QueryClientProvider>
  );
}
