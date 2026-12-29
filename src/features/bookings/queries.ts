import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { isAppError } from '@/data/errors';
import { queryKeys } from '@/lib/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import type { BookingLookup, BookingRequest } from '@/types/domain';

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: BookingRequest) => repositories.bookings.createBooking(request),
    onSettled: (_data, error) => {
      if (!error || isAppError(error, 'SLOT_UNAVAILABLE')) {
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: queryKeys.allAvailability }),
          queryClient.invalidateQueries({ queryKey: queryKeys.allMyBookings }),
          queryClient.invalidateQueries({ queryKey: queryKeys.allMyNotifications }),
        ]);
      }
    },
  });
}

export function useFindBooking() {
  return useMutation({
    mutationFn: (lookup: BookingLookup) => repositories.bookings.findBooking(lookup),
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (lookup: BookingLookup) => repositories.bookings.cancelBooking(lookup),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.allAvailability }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allMyNotifications }),
      ]),
  });
}

export function useMyBookings() {
  const userId = useAuthStore((state) => state.session?.userId);
  return useQuery({
    queryKey: queryKeys.myBookings(userId ?? ''),
    queryFn: () => repositories.bookings.listMyBookings(),
    enabled: userId !== undefined,
  });
}

export function useCancelMyBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reference: string) => repositories.bookings.cancelMyBooking(reference),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.allMyBookings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allAvailability }),
      ]),
  });
}
