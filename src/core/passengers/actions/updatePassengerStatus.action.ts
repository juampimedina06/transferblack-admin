import { adminApi } from '../../api/adminApi';
import type {
  PassengerStatusPayload,
  PassengerStatusResult,
} from '../interfaces/passenger.interface';

export const updatePassengerStatus = async (
  passengerId: string,
  payload: PassengerStatusPayload,
): Promise<PassengerStatusResult> => {
  const { data } = await adminApi.patch<{ data: PassengerStatusResult }>(
    `/admin/passengers/${passengerId}/status`,
    payload,
  );
  return data.data;
};
