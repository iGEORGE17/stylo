import { Stack } from 'expo-router';

import { colors } from '@/constants/theme';
import { useAuthStore } from '@/stores/auth-store';

export const unstable_settings = { anchor: '(tabs)' };

/** Admin screens need an admin account; customer accounts and guests are sent to the admin login. */
export default function AdminLayout() {
  const signedIn = useAuthStore((state) => state.session?.isAdmin === true);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={signedIn} redirectTo="login">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="appointments/index" />
        <Stack.Screen name="appointments/[id]" />
        <Stack.Screen name="services/[id]" />
        <Stack.Screen name="blocked" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}
