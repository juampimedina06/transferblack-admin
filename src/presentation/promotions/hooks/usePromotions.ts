import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminPromotion,
  deactivateAdminPromotion,
  getAdminMerchantsForSelector,
  getAdminPromotions,
  updateAdminPromotion,
} from '../../../core/promotions/actions/promotion.actions';
import type {
  CreatePromotionPayload,
  ListPromotionsFilters,
  PromotionItem,
  UpdatePromotionPayload,
} from '../../../core/promotions/interfaces/promotion.interface';

export const PROMOTIONS_QUERY_KEY = 'admin-promotions';
export const MERCHANTS_SELECTOR_QUERY_KEY = 'admin-merchants-selector';

export const usePromotions = (filters: ListPromotionsFilters) => {
  return useQuery({
    queryKey: [PROMOTIONS_QUERY_KEY, filters],
    queryFn: () => getAdminPromotions(filters),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  });
};

export const useMerchantsSelector = () => {
  return useQuery({
    queryKey: [MERCHANTS_SELECTOR_QUERY_KEY],
    queryFn: getAdminMerchantsForSelector,
    staleTime: 1000 * 60 * 5,
  });
};

export const usePromotionMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: [PROMOTIONS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: ['voucher-analytics', 'promotions-selector'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreatePromotionPayload) => createAdminPromotion(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdatePromotionPayload }) =>
      updateAdminPromotion(id, payload),
    onSuccess: invalidate,
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateAdminPromotion(id, { isActive }),
    onSuccess: invalidate,
  });

  /**
   * Finaliza una promocion: si ya inicio, fija `validUntil = now` y `isActive = false`
   * para dejarla marcada como finalizada; si todavia no habia iniciado (`validFrom >= now`),
   * usa `DELETE /admin/promotions/:id` para evitar violar `validUntil > validFrom`.
   */
  const finalizeMutation = useMutation({
    mutationFn: async (promo: PromotionItem) => {
      const now = new Date();
      const validFrom = new Date(promo.validFrom);
      if (validFrom.getTime() < now.getTime()) {
        return updateAdminPromotion(promo.id, {
          isActive: false,
          validUntil: now.toISOString(),
        });
      }
      return deactivateAdminPromotion(promo.id);
    },
    onSuccess: invalidate,
  });

  return {
    createMutation,
    updateMutation,
    toggleActiveMutation,
    finalizeMutation,
  };
};
