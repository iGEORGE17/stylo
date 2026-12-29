import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/lib/query-keys';
import type { ServiceInput } from '@/types/domain';

export function useServices({ includeInactive = false } = {}) {
  return useQuery({
    queryKey: queryKeys.services(includeInactive),
    queryFn: () => repositories.services.listServices({ includeInactive }),
  });
}

export function useService(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.service(id ?? ''),
    queryFn: () => repositories.services.getService(id!),
    enabled: id !== undefined,
  });
}

export function useSaveService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: ServiceInput }) =>
      id ? repositories.services.updateService(id, input) : repositories.services.createService(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allServices }),
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.services.deleteService(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.allServices }),
  });
}
