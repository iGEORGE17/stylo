import { ChevronRight, LayoutDashboard } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DetailRow } from '@/components/ui/detail-row';
import { PageTitle, Screen } from '@/components/ui/screen';
import { SALON } from '@/constants/salon';
import { colors, ICON_STROKE } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { useSignOut } from '@/features/auth/session';
import { formatPhone } from '@/lib/phone';
import { useAuthStore } from '@/stores/auth-store';

/** Not designed in Stitch: built from the admin Settings screen's card, row and button patterns. */
export default function CustomerSettingsScreen() {
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const signOut = useSignOut();
  const profile = session?.profile;

  return (
    <Screen contentClassName="gap-lg px-page-x pb-lg pt-md">
      <PageTitle title="Settings" subtitle="Your account and the salon." />

      <Card className="gap-sm">
        <AppText variant="label-sm" tone="secondary" className="border-b border-border pb-xs uppercase">
          Account
        </AppText>
        <DetailRow label="Name" value={profile?.fullName || '—'} />
        <DetailRow label="Email" value={session?.email ?? '—'} />
        <DetailRow label="Phone" value={profile?.phone ? formatPhone(profile.phone) : '—'} />
      </Card>

      <Card className="gap-sm">
        <AppText variant="label-sm" tone="secondary" className="border-b border-border pb-xs uppercase">
          Salon
        </AppText>
        <DetailRow label="Name" value={SALON.name} />
        <DetailRow label="Address" value={SALON.address} />
        <DetailRow label="Payment" value={SALON.paymentMethod} />
      </Card>

      {session?.isAdmin && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Salon admin"
          onPress={() => router.push('/admin')}
          className="flex-row items-center justify-between gap-md rounded-lg border border-border bg-surface p-md active:bg-surface-muted"
        >
          <View className="flex-row items-center gap-md">
            <View className="h-10 w-10 items-center justify-center rounded-md border border-border bg-background">
              <LayoutDashboard size={20} color={colors['on-surface']} strokeWidth={ICON_STROKE} />
            </View>
            <AppText variant="title-md">Salon admin</AppText>
          </View>
          <ChevronRight size={16} color={colors['secondary-text']} strokeWidth={ICON_STROKE} />
        </Pressable>
      )}

      {signOut.isError && (
        <AppText variant="body-sm" tone="error" className="text-center">
          {getErrorMessage(signOut.error)}
        </AppText>
      )}
      <Button label="Log out" variant="secondary" loading={signOut.isPending} onPress={() => signOut.mutate()} />
    </Screen>
  );
}
