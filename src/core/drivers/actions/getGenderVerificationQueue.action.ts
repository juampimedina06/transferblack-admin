import { adminApi } from '../../api/adminApi';
import type { GenderVerificationQueue } from '../interfaces/gender-verification.interface';

export const getGenderVerificationQueue = async (limit = 20): Promise<GenderVerificationQueue> => {
  const { data } = await adminApi.get<{ data: GenderVerificationQueue }>(
    '/admin/drivers/gender-verification/queue',
    { params: { limit } },
  );
  return data.data;
};
