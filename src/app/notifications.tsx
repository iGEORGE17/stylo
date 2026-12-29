import { Bell, CalendarCheck, CalendarPlus, CalendarX, Sparkles, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/ui/app-text';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { colors, ICON_STROKE } from '@/constants/theme';
import { describeNotification } from '@/features/notifications/messages';
import { useMarkNotificationsRead, useMyNotifications } from '@/features/notifications/queries';
import { formatRelativeTime } from '@/lib/time';
import type { CustomerNotification, NotificationKind } from '@/types/domain';

const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
  booked: CalendarPlus,
  confirmed: CalendarCheck,
  completed: Sparkles,
  cancelled: CalendarX,
};

/** Not in Stitch: in-app updates about the customer's bookings, built from the list card pattern. */
export default function NotificationsScreen() {
  const router = useRouter();
  const notifications = useMyNotifications();
  const markRead = useMarkNotificationsRead();
  // Keep showing what was new when the screen opened, even after it is marked read.
  const [newIds, setNewIds] = useState<Set<string> | null>(null);
  const { data } = notifications;
  const { mutate: markAllRead } = markRead;

  if (data && newIds === null) {
    setNewIds(new Set(data.filter((item) => !item.read).map((item) => item.id)));
  }

  // Opening the list counts as reading it.
  useEffect(() => {
    if (newIds && newIds.size > 0) markAllRead();
  }, [newIds, markAllRead]);

  const renderItem = (notification: CustomerNotification) => {
    const Icon = KIND_ICONS[notification.kind];
    const isNew = newIds?.has(notification.id) ?? !notification.read;
    const message = describeNotification(notification);
    const time = formatRelativeTime(notification.createdAt);
    return (
      <Pressable
        key={notification.id}
        accessibilityRole="button"
        accessibilityLabel={`${isNew ? 'New. ' : ''}${message.title}. ${message.body} ${time}.`}
        accessibilityHint="Opens your bookings"
        onPress={() => router.navigate('/my-bookings')}
        className={`flex-row gap-md rounded-lg border p-md active:bg-surface-muted ${isNew ? 'border-primary bg-surface' : 'border-border bg-surface'}`}
      >
        <View className="h-10 w-10 items-center justify-center rounded-md border border-border bg-background">
          <Icon size={20} color={colors['on-surface']} strokeWidth={ICON_STROKE} />
        </View>
        <View className="flex-1 gap-xs">
          <View className="flex-row items-center justify-between gap-sm">
            <AppText variant="title-md" numberOfLines={1} className="flex-1">
              {message.title}
            </AppText>
            {isNew && <View className="h-2 w-2 rounded-full bg-error" />}
          </View>
          <AppText variant="body-sm" tone="secondary">
            {message.body}
          </AppText>
          <AppText variant="label-sm" tone="secondary">
            {time}
          </AppText>
        </View>
      </Pressable>
    );
  };

  return (
    <Screen
      header={<ScreenHeader title="Notifications" />}
      refreshControl={
        <RefreshControl
          refreshing={notifications.isRefetching}
          onRefresh={() => {
            notifications.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      {notifications.isPending ? (
        <LoadingState />
      ) : notifications.isError ? (
        <ErrorState error={notifications.error} onRetry={() => notifications.refetch()} />
      ) : notifications.data.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          message="Updates about your bookings, such as confirmations, will appear here."
        />
      ) : (
        <View className="gap-sm">{notifications.data.map(renderItem)}</View>
      )}
    </Screen>
  );
}
