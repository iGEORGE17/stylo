import { LinkIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import * as Linking from 'expo-linking';
import { Redirect, useRouter } from 'expo-router';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { getErrorMessage } from '@/data/errors';
import { useCompleteAuthLink, useFinishWelcome } from '@/features/auth/session';
import { useAuthStore } from '@/stores/auth-store';

/** Where email confirmation links (and, on Android, Apple/Google sign-in) land. */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const url = Linking.useLinkingURL();
  const completeLink = useCompleteAuthLink();
  const finishWelcome = useFinishWelcome();
  const signedIn = useAuthStore((state) => state.session !== null);

  const { mutate: complete } = completeLink;
  useEffect(() => {
    if (url) complete(url, { onSuccess: (session) => session && finishWelcome() });
  }, [url, complete, finishWelcome]);

  // Also covers the link having already been used by the browser sign-in flow.
  if (signedIn && !completeLink.isPending) return <Redirect href="/" />;

  if (completeLink.isError || (completeLink.isSuccess && !signedIn)) {
    return (
      <Screen contentClassName="grow justify-center gap-lg px-page-x py-lg">
        <EmptyState
          icon={LinkIcon}
          title="Could not sign you in"
          message={completeLink.isError ? getErrorMessage(completeLink.error) : 'This link is no longer valid.'}
        />
        <Button label="Back to sign in" variant="secondary" onPress={() => router.replace('/sign-in')} />
      </Screen>
    );
  }

  return (
    <Screen contentClassName="grow justify-center px-page-x">
      <LoadingState />
    </Screen>
  );
}
