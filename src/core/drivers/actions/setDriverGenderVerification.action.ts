import { adminApi } from '../../api/adminApi';
import type {
  GenderVerificationPayload,
  GenderVerificationResult,
} from '../interfaces/gender-verification.interface';

export const setDriverGenderVerification = async (
  driverId: string,
  payload: GenderVerificationPayload,
): Promise<GenderVerificationResult> => {
  const { data } = await adminApi.patch<{ data: GenderVerificationResult }>(
    `/admin/drivers/${driverId}/gender-verification`,
    payload,
  );
  return data.data;
};

/** Código de error del backend (`error.code`), si la respuesta lo trae. */
export const getApiErrorCode = (error: unknown): string | undefined =>
  (error as { response?: { data?: { error?: { code?: string } } } })?.response?.data?.error?.code;
