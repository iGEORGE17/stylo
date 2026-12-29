import { CalendarOff, ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DetailRow } from '@/components/ui/detail-row';
import { PageTitle, Screen } from '@/components/ui/screen';
import { SALON } from '@/constants/salon';
import { colors, ICON_STROKE } from '@/constants/theme';
import { dataSource } from '@/data';
import { getErrorMessage } from '@/data/errors';
import { useSignOut } from '@/features/auth/session';
import { useAuthStore } from '@/stores/auth-store';

/** Not designed in Stitch: a minimal screen built from the existing card, row and button patterns. */
export default function SettingsScreen() {
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const signOut = useSignOut();
  // Back to the customer side once signed out. Not an onSuccess callback: this screen unmounts first.
  const logOut = () =>
    signOut.mutateAsync().then(
      () => router.replace('/'),
      () => undefined, // shown below from signOut.error
    );

  return (
    <Screen contentClassName="gap-lg px-page-x pb-lg pt-md">
      <PageTitle title="Settings" subtitle="Your salon and account." />

      <Card className="gap-sm">
        <AppText variant="label-sm" tone="secondary" className="border-b border-border pb-xs uppercase">
          Salon
        </AppText>
        <DetailRow label="Name" value={SALON.name} />
        <DetailRow label="Address" value={SALON.address} />
        <DetailRow label="Payment" value={SALON.paymentMethod} />
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Blocked dates and times"
        onPress={() => router.push('/admin/blocked')}
        className="flex-row items-center justify-between gap-md rounded-lg border border-border bg-surface p-md active:bg-surface-muted"
      >
        <View className="flex-row items-center gap-md">
          <View className="h-10 w-10 items-center justify-center rounded-md border border-border bg-background">
            <CalendarOff size={20} color={colors['on-surface']} strokeWidth={ICON_STROKE} />
          </View>
          <AppText variant="title-md">Blocked dates & times</AppText>
        </View>
        <ChevronRight size={16} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />
      </Pressable>

      <Card className="gap-sm">
        <AppText variant="label-sm" tone="secondary" className="border-b border-border pb-xs uppercase">
          Account
        </AppText>
        <DetailRow label="Signed in as" value={session?.email ?? '—'} />
        <View className="flex-row items-center justify-between">
          <AppText variant="body-md" tone="secondary">
            Data
          </AppText>
          <Badge label={dataSource === 'mock' ? 'Mock data' : 'Supabase'} tone={dataSource === 'mock' ? 'pending' : 'success'} />
        </View>
      </Card>

      {signOut.isError && (
        <AppText variant="body-sm" tone="error" className="text-center">
          {getErrorMessage(signOut.error)}
        </AppText>
      )}
      <Button label="Log out" variant="secondary" loading={signOut.isPending} onPress={logOut} />
    </Screen>
  );
}
