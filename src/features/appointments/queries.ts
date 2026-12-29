import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/lib/query-keys';
import type { AppointmentStatus, DateKey } from '@/types/domain';

export function useAppointments(date: DateKey) {
  return useQuery({
    queryKey: queryKeys.appointments(date),
    queryFn: () => repositories.appointments.listAppointments(date),
  });
}

export function useAppointment(id: string) {
  return useQuery({
    queryKey: queryKeys.appointment(id),
    queryFn: () => repositories.appointments.getAppointment(id),
  });
}

export function useUpdateAppointmentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AppointmentStatus }) =>
      repositories.appointments.updateStatus(id, status),
    onSuccess: (appointment) => {
      queryClient.setQueryData(queryKeys.appointment(appointment.id), appointment);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.allAppointments }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allAvailability }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allMyNotifications }),
      ]);
    },
  });
}
