import { ChevronLeft } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BrandMark } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { PageTitle } from '@/components/ui/screen';
import { colors } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';
import { useFinishWelcome, useSocialSignIn } from '@/features/auth/session';
import { useBookingStore } from '@/stores/booking-store';
import type { SocialProvider } from '@/types/domain';

import { AppleLogo, GoogleLogo } from './provider-logos';

/** Back button (only when there is somewhere to go back to) and "Continue as guest". */
export function AuthHeader() {
  const router = useRouter();
  const finishWelcome = useFinishWelcome();
  const setResumeAfterSignIn = useBookingStore((state) => state.setResumeAfterSignIn);
  const leave = () => {
    finishWelcome();
    setResumeAfterSignIn(false);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
  return (
    <View className="flex-row items-center justify-between px-page-x py-sm">
      {router.canGoBack() ? (
        <IconButton icon={ChevronLeft} accessibilityLabel="Go back" onPress={() => router.back()} />
      ) : (
        <View className="h-11 w-11" />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Continue as guest"
        onPress={leave}
        className="h-11 justify-center px-sm"
      >
        <AppText variant="label-md" tone="secondary">
          Continue as guest
        </AppText>
      </Pressable>
    </View>
  );
}

export function AuthIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View className="gap-md">
      <View className="h-12 w-12 items-center justify-center rounded-md bg-primary">
        <BrandMark size={24} color={colors['on-primary']} />
      </View>
      <PageTitle title={title} subtitle={subtitle} />
    </View>
  );
}

const PROVIDERS: { provider: SocialProvider; label: string }[] = [
  { provider: 'apple', label: 'Apple' },
  { provider: 'google', label: 'Google' },
];

/** "or" divider with the Apple and Google buttons. */
export function SocialSignIn() {
  const socialSignIn = useSocialSignIn();
  const busyWith = socialSignIn.isPending ? socialSignIn.variables : undefined;
  return (
    <View className="gap-md">
      <View className="flex-row items-center gap-md" importantForAccessibility="no-hide-descendants">
        <View className="h-px flex-1 bg-border" />
        <AppText variant="body-sm" tone="secondary">
          or
        </AppText>
        <View className="h-px flex-1 bg-border" />
      </View>
      <View className="flex-row gap-sm">
        {PROVIDERS.map(({ provider, label }) => (
          <Pressable
            key={provider}
            accessibilityRole="button"
            accessibilityLabel={`Continue with ${label}`}
            accessibilityState={{ disabled: socialSignIn.isPending, busy: busyWith === provider }}
            disabled={socialSignIn.isPending}
            onPress={() => socialSignIn.mutate(provider)}
            className="h-14 flex-1 flex-row items-center justify-center gap-sm rounded-md border border-border bg-surface px-md active:bg-surface-muted"
          >
            {busyWith === provider ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                {provider === 'apple' ? <AppleLogo color={colors['on-surface']} /> : <GoogleLogo />}
                <AppText variant="label-md">{label}</AppText>
              </>
            )}
          </Pressable>
        ))}
      </View>
      {socialSignIn.isError && (
        <AppText variant="body-sm" tone="error" className="text-center" accessibilityLiveRegion="polite">
          {getErrorMessage(socialSignIn.error)}
        </AppText>
      )}
    </View>
  );
}

/** "New to Stylo? Create an account" style footer line. */
export function AuthSwitch({ prompt, action, onPress }: { prompt: string; action: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${prompt} ${action}`} onPress={onPress} hitSlop={8}>
      <AppText variant="body-sm" tone="secondary">
        {`${prompt} `}
        <AppText variant="label-md">{action}</AppText>
      </AppText>
    </Pressable>
  );
}
