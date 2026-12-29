import { Check, CircleAlert, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { colors, ICON_STROKE } from '@/constants/theme';
import { getErrorMessage } from '@/data/errors';

import { AppText } from './app-text';
import { Button } from './button';
import { Card } from './card';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  tone?: 'neutral' | 'success';
  children?: React.ReactNode;
}

/** Centered card from the "Empty states" Stitch screen. */
export function EmptyState({ icon: Icon, title, message, tone = 'neutral', children }: EmptyStateProps) {
  const success = tone === 'success';
  return (
    <Card className="items-center gap-sm p-lg" accessibilityRole="summary">
      <View
        className={`h-12 w-12 items-center justify-center rounded-full border ${success ? 'border-olive-accent/30 bg-olive-tint' : 'border-border bg-background'}`}
      >
        <Icon
          size={20}
          strokeWidth={success ? 2 : ICON_STROKE}
          color={success ? colors['on-olive-tint'] : colors['secondary-text']}
        />
      </View>
      <AppText variant="title-md" className="text-center">
        {title}
      </AppText>
      <AppText variant="body-sm" tone="secondary" className="text-center">
        {message}
      </AppText>
      {children}
    </Card>
  );
}

export function SuccessState({ title, message }: { title: string; message: string }) {
  return <EmptyState icon={Check} tone="success" title={title} message={message} />;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <EmptyState icon={CircleAlert} title="Could not load" message={getErrorMessage(error)}>
      <View className="mt-sm w-full">
        <Button label="Try again" variant="secondary" size="compact" onPress={onRetry} />
      </View>
    </EmptyState>
  );
}

export function LoadingState() {
  return (
    <View className="items-center justify-center py-2xl" accessibilityLabel="Loading">
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}
