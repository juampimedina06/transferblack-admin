import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminMerchant,
  deactivateAdminMerchant,
  getAdminMerchants,
  rotateAdminMerchantApiKey,
  updateAdminMerchant,
  uploadAdminMerchantLogo,
} from '../../../core/merchants/actions/merchant.actions';
import type {
  CreateMerchantPayload,
  ListMerchantsFilters,
  UpdateMerchantPayload,
} from '../../../core/merchants/interfaces/merchant.interface';
import { MERCHANTS_SELECTOR_QUERY_KEY } from '../../promotions/hooks/usePromotions';

export const MERCHANTS_QUERY_KEY = 'admin-merchants';

export const useMerchants = (filters: ListMerchantsFilters) => {
  return useQuery({
    queryKey: [MERCHANTS_QUERY_KEY, filters],
    queryFn: () => getAdminMerchants(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
};

export const useMerchantMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: [MERCHANTS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: [MERCHANTS_SELECTOR_QUERY_KEY] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateMerchantPayload) => createAdminMerchant(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMerchantPayload }) =>
      updateAdminMerchant(id, payload),
    onSuccess: invalidate,
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      isActive ? updateAdminMerchant(id, { isActive: true }) : deactivateAdminMerchant(id),
    onSuccess: invalidate,
  });

  const uploadLogoMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      uploadAdminMerchantLogo(id, file),
    onSuccess: invalidate,
  });

  const rotateApiKeyMutation = useMutation({
    mutationFn: (id: string) => rotateAdminMerchantApiKey(id),
  });

  return {
    createMutation,
    updateMutation,
    toggleActiveMutation,
    uploadLogoMutation,
    rotateApiKeyMutation,
  };
};
