import { adminApi } from '../../api/adminApi';
import type {
  CreatePromotionPayload,
  ListPromotionsFilters,
  PaginatedMerchantsResponse,
  PaginatedPromotionsResponse,
  PromotionItem,
  UpdatePromotionPayload,
} from '../interfaces/promotion.interface';

export const getAdminPromotions = async (
  filters: ListPromotionsFilters,
): Promise<PaginatedPromotionsResponse> => {
  const { data } = await adminApi.get<PaginatedPromotionsResponse>('/admin/promotions', {
    params: filters,
  });
  return data;
};

export const getAdminPromotionById = async (promotionId: string): Promise<PromotionItem> => {
  const { data } = await adminApi.get<{ data: PromotionItem }>(`/admin/promotions/${promotionId}`);
  return data.data;
};

export const createAdminPromotion = async (
  payload: CreatePromotionPayload,
): Promise<PromotionItem> => {
  const { data } = await adminApi.post<{ data: PromotionItem }>('/admin/promotions', payload);
  return data.data;
};

export const updateAdminPromotion = async (
  promotionId: string,
  payload: UpdatePromotionPayload,
): Promise<PromotionItem> => {
  const { data } = await adminApi.patch<{ data: PromotionItem }>(
    `/admin/promotions/${promotionId}`,
    payload,
  );
  return data.data;
};

export const deactivateAdminPromotion = async (promotionId: string): Promise<PromotionItem> => {
  const { data } = await adminApi.delete<{ data: PromotionItem }>(
    `/admin/promotions/${promotionId}`,
  );
  return data.data;
};

export const getAdminMerchantsForSelector = async (): Promise<PaginatedMerchantsResponse> => {
  const { data } = await adminApi.get<PaginatedMerchantsResponse>('/admin/merchants', {
    params: { page: 1, limit: 100 },
  });
  return data;
};
