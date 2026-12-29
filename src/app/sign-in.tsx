import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail } from 'lucide-react-native';
import { useRef } from 'react';
import { Pressable, View, type TextInputInstance } from 'react-native';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';

import { AuthHeader, AuthIntro, AuthSwitch, SocialSignIn } from '@/components/auth/auth-parts';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Footer, Screen } from '@/components/ui/screen';
import { FormTextField } from '@/components/ui/text-field';
import { dataSource } from '@/data';
import { getErrorMessage } from '@/data/errors';
import { MOCK_CUSTOMER } from '@/data/mock/seed';
import { signInSchema, type SignInForm } from '@/features/auth/schema';
import { useSignIn } from '@/features/auth/session';

/** Stitch "User Login". On success the route guard returns to the screen underneath, or Home. */
export default function SignInScreen() {
  const router = useRouter();
  const signIn = useSignIn();
  const passwordRef = useRef<TextInputInstance>(null);
  const { control, handleSubmit } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    if (!signIn.isPending) signIn.mutate(values);
  });

  return (
    <Screen
      header={<AuthHeader />}
      contentClassName="grow justify-center gap-xl px-page-x py-lg"
      footer={
        <Footer bordered={false} gap="md">
          <AuthSwitch prompt="New to Stylo?" action="Create an account" onPress={() => router.push('/sign-up')} />
        </Footer>
      }
    >
      <AuthIntro title="Welcome back." subtitle="Sign in to view and manage your bookings." />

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
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <View className="gap-xs">
          <FormTextField
            control={control}
            name="password"
            label="Password"
            icon={Lock}
            revealable
            ref={passwordRef}
            placeholder="Enter your password"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => onSubmit()}
          />
          <View className="flex-row justify-end">
            <Pressable accessibilityRole="link" onPress={() => router.push('/forgot-password')} hitSlop={8} className="py-xs">
              <AppText variant="label-sm" tone="secondary">
                Forgot password?
              </AppText>
            </Pressable>
          </View>
        </View>
        {signIn.isError && (
          <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(signIn.error)}
          </AppText>
        )}
        <Button label="Sign in" loading={signIn.isPending} onPress={onSubmit} className="mt-xs" />
        {dataSource === 'mock' && (
          <AppText variant="body-sm" tone="secondary" className="text-center">
            {`Mock mode: ${MOCK_CUSTOMER.email} / ${MOCK_CUSTOMER.password}`}
          </AppText>
        )}
      </View>

      <SocialSignIn />
    </Screen>
  );
}
