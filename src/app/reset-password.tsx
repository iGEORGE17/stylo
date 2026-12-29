import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, LinkIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { useForm } from 'react-hook-form';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PageTitle, Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, LoadingState, SuccessState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { getErrorMessage } from '@/data/errors';
import { newPasswordSchema, type NewPasswordForm } from '@/features/auth/schema';
import { useCompleteAuthLink, useUpdatePassword } from '@/features/auth/session';
import { useAuthStore } from '@/stores/auth-store';

/** Opened from the password-reset email. Not in Stitch: built from the existing form patterns. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const url = Linking.useLinkingURL();
  const completeLink = useCompleteAuthLink();
  const updatePassword = useUpdatePassword();
  const signedIn = useAuthStore((state) => state.session !== null);
  const confirmRef = useRef<TextInputInstance>(null);
  const { control, handleSubmit } = useForm<NewPasswordForm>({
    resolver: zodResolver(newPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirmPassword: '' },
  });

  // The link carries a one-time sign-in; exchange it once when the screen opens.
  const { mutate: complete } = completeLink;
  useEffect(() => {
    if (url) complete(url);
  }, [url, complete]);

  const onSubmit = handleSubmit(({ password }) => {
    if (!updatePassword.isPending) updatePassword.mutate(password);
  });

  const header = <ScreenHeader />;

  if (updatePassword.isSuccess) {
    return (
      <Screen header={header}>
        <SuccessState title="Password updated" message="You're signed in with your new password." />
        <Button label="Continue" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  if (completeLink.isPending || (url && completeLink.isIdle)) {
    return (
      <Screen header={header}>
        <LoadingState />
      </Screen>
    );
  }
  if (!signedIn) {
    return (
      <Screen header={header}>
        <EmptyState
          icon={LinkIcon}
          title="Link expired"
          message={completeLink.isError ? getErrorMessage(completeLink.error) : 'Open the reset link from your email on this phone.'}
        />
        <Button label="Request a new link" variant="secondary" onPress={() => router.replace('/forgot-password')} />
      </Screen>
    );
  }

  return (
    <Screen header={header}>
      <PageTitle title="New password." subtitle="Choose a password you haven't used here before." />
      <View className="gap-md">
        <FormTextField
          control={control}
          name="password"
          label="New password"
          icon={Lock}
          revealable
          placeholder="At least 8 characters"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="confirmPassword"
          label="Confirm password"
          icon={Lock}
          revealable
          ref={confirmRef}
          placeholder="Type it again"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={() => onSubmit()}
        />
        {updatePassword.isError && (
          <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(updatePassword.error)}
          </AppText>
        )}
        <Button label="Save new password" loading={updatePassword.isPending} onPress={onSubmit} />
      </View>
    </Screen>
  );
}
