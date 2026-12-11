import { useQuery } from '@tanstack/react-query';
import { getGenderVerificationQueue } from '../../../core/drivers/actions/getGenderVerificationQueue.action';

export const GENDER_QUEUE_KEY = ['gender-verification-queue'] as const;

export const useGenderVerificationQueue = (limit = 20) =>
  useQuery({
    queryKey: [...GENDER_QUEUE_KEY, limit],
    queryFn: () => getGenderVerificationQueue(limit),
    staleTime: 1000 * 15,
    refetchInterval: 30000,
  });
