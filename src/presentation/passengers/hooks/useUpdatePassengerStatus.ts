import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updatePassengerStatus } from '../../../core/passengers/actions/updatePassengerStatus.action';
import type { PassengerStatusPayload } from '../../../core/passengers/interfaces/passenger.interface';
import { extractApiErrorMessage } from '../../../core/api/adminApi';

export const useUpdatePassengerStatus = (passengerId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PassengerStatusPayload) => updatePassengerStatus(passengerId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['passenger-detail', passengerId] });
      queryClient.invalidateQueries({ queryKey: ['passengers'] });
    },
    onError: (error: unknown) => {
      alert(extractApiErrorMessage(error, 'No se pudo actualizar el estado de la cuenta'));
    },
  });
};
