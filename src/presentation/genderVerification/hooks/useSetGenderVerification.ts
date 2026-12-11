import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getApiErrorCode,
  setDriverGenderVerification,
} from '../../../core/drivers/actions/setDriverGenderVerification.action';
import {
  DRIVER_GENDER_CHANGED_MESSAGE,
  type GenderVerificationPayload,
  type GenderVerificationQueue,
} from '../../../core/drivers/interfaces/gender-verification.interface';
import type { DriverDetailResponse } from '../../../core/drivers/interfaces/driver-detail.interface';
import { extractApiErrorMessage } from '../../../core/api/adminApi';
import { GENDER_QUEUE_KEY } from './useGenderVerificationQueue';

interface SetGenderVerificationVars {
  driverId: string;
  payload: GenderVerificationPayload;
}

/**
 * Valida (o quita la validación de) el género de un chofer. Al validar, el
 * chofer sale de la cola al instante (optimista) para que revisar el
 * siguiente sea un solo clic.
 */
export const useSetGenderVerification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ driverId, payload }: SetGenderVerificationVars) =>
      setDriverGenderVerification(driverId, payload),
    onMutate: async ({ driverId, payload }) => {
      if (!payload.verified) return { snapshots: [] };
      await queryClient.cancelQueries({ queryKey: GENDER_QUEUE_KEY });
      const snapshots = queryClient.getQueriesData<GenderVerificationQueue>({
        queryKey: GENDER_QUEUE_KEY,
      });
      queryClient.setQueriesData<GenderVerificationQueue>({ queryKey: GENDER_QUEUE_KEY }, (old) =>
        old
          ? {
              drivers: old.drivers.filter((d) => d.driver_id !== driverId),
              total: Math.max(0, old.total - 1),
            }
          : old,
      );
      return { snapshots };
    },
    onSuccess: (result, { driverId }) => {
      queryClient.setQueryData<DriverDetailResponse>(['driver-detail', driverId], (old) =>
        old
          ? {
              ...old,
              driverProfile: {
                ...old.driverProfile,
                genderVerifiedAt: result.gender_verified_at,
                genderVerifiedBy: result.gender_verified_by,
              },
            }
          : old,
      );
    },
    onError: (error, _vars, context) => {
      context?.snapshots.forEach(([key, data]) => queryClient.setQueryData(key, data));
      const code = getApiErrorCode(error);
      if (code === 'DRIVER_GENDER_CHANGED') {
        alert(DRIVER_GENDER_CHANGED_MESSAGE);
      } else if (code === 'DRIVER_GENDER_MISSING') {
        alert('El chofer todavía no declaró su género.');
      } else {
        alert(extractApiErrorMessage(error, 'No se pudo actualizar la validación del género'));
      }
    },
    onSettled: (_data, _error, { driverId }) => {
      queryClient.invalidateQueries({ queryKey: GENDER_QUEUE_KEY });
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['driver-detail', driverId] });
    },
  });
};
