import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react-native';
import { View } from 'react-native';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PageTitle, Screen, ScreenHeader } from '@/components/ui/screen';
import { SuccessState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { getErrorMessage } from '@/data/errors';
import { forgotPasswordSchema, type ForgotPasswordForm } from '@/features/auth/schema';
import { useRequestPasswordReset } from '@/features/auth/session';

/** Not in Stitch: built from the Login screen's form and the "Empty states" success card. */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const requestReset = useRequestPasswordReset();
  const { control, handleSubmit, getValues } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(({ email }) => {
    if (!requestReset.isPending) requestReset.mutate(email);
  });

  return (
    <Screen header={<ScreenHeader />}>
      <PageTitle title="Reset password." subtitle="Enter your email and we'll send you a link to set a new password." />
      {requestReset.isSuccess ? (
        <View className="gap-md">
          <SuccessState
            title="Check your email"
            message={`If an account exists for ${getValues('email').trim()}, you'll get a link to reset your password. Open it on this phone.`}
          />
          <Button label="Back to sign in" variant="secondary" onPress={() => router.back()} />
        </View>
      ) : (
        <View className="gap-md">
          <FormTextField
            control={control}
            name="email"
            label="Email"
            icon={Mail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            returnKeyType="send"
            onSubmitEditing={() => onSubmit()}
          />
          {requestReset.isError && (
            <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
              {getErrorMessage(requestReset.error)}
            </AppText>
          )}
          <Button label="Send reset link" loading={requestReset.isPending} onPress={onSubmit} />
        </View>
      )}
    </Screen>
  );
}
