import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, Phone, User } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { useForm } from 'react-hook-form';
import { useRouter } from 'expo-router';

import { AuthHeader, AuthIntro, AuthSwitch, SocialSignIn } from '@/components/auth/auth-parts';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Footer, Screen } from '@/components/ui/screen';
import { SuccessState } from '@/components/ui/states';
import { FormTextField } from '@/components/ui/text-field';
import { getErrorMessage } from '@/data/errors';
import { signUpSchema, type SignUpForm } from '@/features/auth/schema';
import { useSignUp } from '@/features/auth/session';
import { normalizeNigerianPhone } from '@/lib/phone';

/** Stitch "User Sign Up". */
export default function SignUpScreen() {
  const router = useRouter();
  const signUp = useSignUp();
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);
  const phoneRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const { control, handleSubmit } = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: { fullName: '', phone: '', email: '', password: '' },
  });

  const goToSignIn = () => (router.canGoBack() ? router.back() : router.replace('/sign-in'));

  const onSubmit = handleSubmit((values) => {
    if (signUp.isPending) return;
    signUp.mutate(
      {
        fullName: values.fullName.trim(),
        phone: normalizeNigerianPhone(values.phone)!,
        email: values.email.trim(),
        password: values.password,
      },
      // With email confirmation on there is no session yet; otherwise the route guard moves on.
      { onSuccess: ({ session }) => !session && setConfirmationSentTo(values.email.trim()) },
    );
  });

  if (confirmationSentTo) {
    return (
      <Screen header={<AuthHeader />} contentClassName="grow justify-center gap-lg px-page-x py-lg">
        <SuccessState
          title="Check your email"
          message={`We sent a confirmation link to ${confirmationSentTo}. Open it on this phone to finish creating your account.`}
        />
        <Button label="Back to sign in" variant="secondary" onPress={goToSignIn} />
      </Screen>
    );
  }

  return (
    <Screen
      header={<AuthHeader />}
      contentClassName="grow justify-center gap-lg px-page-x py-md"
      footer={
        <Footer bordered={false} gap="md">
          <AuthSwitch prompt="Already have an account?" action="Sign in" onPress={goToSignIn} />
        </Footer>
      }
    >
      <AuthIntro title="Create account." subtitle="Save your details for faster bookings." />

      <View className="gap-md">
        <FormTextField
          control={control}
          name="fullName"
          label="Full name"
          icon={User}
          placeholder="Enter your full name"
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="phone"
          label="Phone number"
          prefix="+234"
          prefixIcon={Phone}
          ref={phoneRef}
          placeholder="809 234 5678"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="email"
          label="Email"
          icon={Mail}
          ref={emailRef}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="password"
          label="Password"
          icon={Lock}
          revealable
          ref={passwordRef}
          placeholder="Create a password"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={() => onSubmit()}
        />
        {signUp.isError && (
          <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(signUp.error)}
          </AppText>
        )}
        <Button label="Create account" loading={signUp.isPending} onPress={onSubmit} className="mt-xs" />
      </View>

      <SocialSignIn />
    </Screen>
  );
}
