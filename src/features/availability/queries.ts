import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/lib/query-keys';
import type { BlockedSlotInput, DateKey, WorkingDay } from '@/types/domain';

export function useAvailability(from: DateKey, to: DateKey) {
  return useQuery({
    queryKey: queryKeys.availability(from, to),
    queryFn: () => repositories.availability.getAvailability(from, to),
    staleTime: 30_000,
  });
}

export function useWorkingDays() {
  return useQuery({
    queryKey: queryKeys.workingHours,
    queryFn: () => repositories.availability.getWorkingDays(),
  });
}

export function useSaveWorkingDays() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (days: WorkingDay[]) => repositories.availability.saveWorkingDays(days),
    onSuccess: (days) => {
      queryClient.setQueryData(queryKeys.workingHours, days);
      return queryClient.invalidateQueries({ queryKey: queryKeys.allAvailability });
    },
  });
}

export function useBlockedSlots(fromDate: DateKey) {
  return useQuery({
    queryKey: queryKeys.blockedSlots,
    queryFn: () => repositories.availability.listBlockedSlots(fromDate),
  });
}

function useInvalidateBlocks() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.blockedSlots }),
      queryClient.invalidateQueries({ queryKey: queryKeys.allAvailability }),
    ]);
}

export function useCreateBlockedSlot() {
  const invalidate = useInvalidateBlocks();
  return useMutation({
    mutationFn: (input: BlockedSlotInput) => repositories.availability.createBlockedSlot(input),
    onSuccess: invalidate,
  });
}

export function useDeleteBlockedSlot() {
  const invalidate = useInvalidateBlocks();
  return useMutation({
    mutationFn: (id: string) => repositories.availability.deleteBlockedSlot(id),
    onSuccess: invalidate,
  });
}
