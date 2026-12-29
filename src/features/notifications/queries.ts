import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/lib/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import type { CustomerNotification } from '@/types/domain';

export function useMyNotifications() {
  const userId = useAuthStore((state) => state.session?.userId);
  return useQuery({
    queryKey: queryKeys.myNotifications(userId ?? ''),
    queryFn: () => repositories.notifications.listMyNotifications(),
    enabled: userId !== undefined,
  });
}

export function useUnreadNotificationCount(): number {
  const { data } = useMyNotifications();
  return data?.filter((notification) => !notification.read).length ?? 0;
}

/** Marks everything read on the server and in the cache, without refetching the open list. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.session?.userId);
  return useMutation({
    mutationFn: () => repositories.notifications.markAllRead(),
    onSuccess: () => {
      if (!userId) return;
      queryClient.setQueryData<CustomerNotification[]>(queryKeys.myNotifications(userId), (current) =>
        current?.map((notification) => ({ ...notification, read: true })),
      );
    },
  });
}
