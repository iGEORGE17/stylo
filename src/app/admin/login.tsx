import { zodResolver } from '@hookform/resolvers/zod';
import { useRef } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { useForm } from 'react-hook-form';

import { BrandMark } from '@/components/service-icon';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { PageTitle, Screen } from '@/components/ui/screen';
import { FormTextField } from '@/components/ui/text-field';
import { colors } from '@/constants/theme';
import { dataSource } from '@/data';
import { getErrorMessage } from '@/data/errors';
import { MOCK_ADMIN } from '@/data/mock/seed';
import { signInSchema, type SignInForm } from '@/features/auth/schema';
import { useAdminSignIn } from '@/features/auth/session';

export default function AdminLoginScreen() {
  const signIn = useAdminSignIn();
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
    <Screen contentClassName="grow justify-center gap-xl px-page-x py-xl">
      <View className="gap-md">
        <View className="h-12 w-12 items-center justify-center rounded-md bg-primary">
          <BrandMark size={24} color={colors['on-primary']} />
        </View>
        <PageTitle title="Welcome back." subtitle="Manage your salon appointments." />
      </View>

      <View className="gap-md">
        <FormTextField
          control={control}
          name="email"
          label="Email"
          placeholder="admin@stylolagos.ng"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <FormTextField
          control={control}
          name="password"
          label="Password"
          ref={passwordRef}
          placeholder="Enter your password"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => onSubmit()}
        />
        {signIn.isError && (
          <AppText variant="body-sm" tone="error" accessibilityLiveRegion="polite">
            {getErrorMessage(signIn.error)}
          </AppText>
        )}
        <Button label="Log in" loading={signIn.isPending} onPress={onSubmit} className="mt-sm" />
        {dataSource === 'mock' && (
          <AppText variant="body-sm" tone="secondary" className="text-center">
            {`Mock mode: ${MOCK_ADMIN.email} / ${MOCK_ADMIN.password}`}
          </AppText>
        )}
      </View>
    </Screen>
  );
}
