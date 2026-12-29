import { ArrowLeft } from 'lucide-react-native';
import type { ReactElement, ReactNode, Ref } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type RefreshControlProps,
  type ScrollViewInstance,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarVisible } from '@/components/navigation/tab-bar-visible';
import { spacing } from '@/constants/design-tokens';

import { AppText } from './app-text';
import { IconButton } from './icon-button';

interface ScreenProps {
  children: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  /** Classes for the scrolling content container. */
  contentClassName?: string;
  refreshControl?: ReactElement<RefreshControlProps>;
  scrollRef?: Ref<ScrollViewInstance>;
}

/**
 * Safe-area aware page: optional header, scrolling content, and a footer that stays above the keyboard.
 * Bottom spacing: the footer, or the tab bar, covers the home indicator / Android navigation bar;
 * on other screens the scrolling content ends 24 px above it.
 */
export function Screen({
  children,
  header,
  footer,
  contentClassName = 'gap-lg px-page-x pb-lg',
  refreshControl,
  scrollRef,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const inTabs = useTabBarVisible();
  const ownsBottomEdge = !footer && !inTabs;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background"
      style={{ paddingTop: insets.top }}
    >
      {header}
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName={`grow ${contentClassName}`}
        contentContainerStyle={ownsBottomEdge ? { paddingBottom: spacing.lg + insets.bottom } : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
      {footer}
    </KeyboardAvoidingView>
  );
}

interface ScreenHeaderProps {
  title?: string;
  /** Element at the right edge, such as the "Step 1 of 2" badge. */
  right?: ReactNode;
}

/** Back button with either a title beside it or an element at the far right. */
export function ScreenHeader({ title, right }: ScreenHeaderProps) {
  const router = useRouter();
  return (
    <View className="flex-row items-center justify-between gap-md px-page-x pb-md pt-sm">
      <View className="flex-1 flex-row items-center gap-md">
        <IconButton icon={ArrowLeft} accessibilityLabel="Go back" onPress={() => router.back()} />
        {title && (
          <AppText variant="headline-md" accessibilityRole="header" numberOfLines={1} className="flex-1">
            {title}
          </AppText>
        )}
      </View>
      {right}
    </View>
  );
}

interface FooterProps {
  children: ReactNode;
  bordered?: boolean;
  gap?: 'sm' | 'md';
}

/** Bottom action area pinned below the scrolling content. */
export function Footer({ children, bordered = true, gap = 'sm' }: FooterProps) {
  const insets = useSafeAreaInsets();
  // Above a tab bar, the tab bar already clears the home indicator.
  const inTabs = useTabBarVisible();
  return (
    <View
      className={`items-center bg-background px-page-x pt-md ${bordered ? 'border-t border-border' : ''} ${gap === 'md' ? 'gap-md' : 'gap-sm'}`}
      style={{ paddingBottom: inTabs ? 16 : Math.max(insets.bottom, 16) }}
    >
      {children}
    </View>
  );
}

/** Large page heading with supporting text ("Pick a time." / "Choose when you'd like to visit."). */
export function PageTitle({ title, subtitle, eyebrow }: { title: string; subtitle?: string; eyebrow?: string }) {
  return (
    <View className="gap-xs">
      {eyebrow && (
        <AppText variant="label-sm" tone="success" className="tracking-wider">
          {eyebrow}
        </AppText>
      )}
      <AppText variant="display" accessibilityRole="header">
        {title}
      </AppText>
      {subtitle && (
        <AppText variant="body-md" tone="secondary">
          {subtitle}
        </AppText>
      )}
    </View>
  );
}
