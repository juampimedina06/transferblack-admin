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
  const params: Record<string, string | number | boolean> = {};
  if (filters.page !== undefined) params.page = Math.max(1, filters.page);
  if (filters.limit !== undefined) params.limit = filters.limit;
  if (filters.merchantId) params.merchantId = filters.merchantId;
  if (filters.discountType) params.discountType = filters.discountType;
  if (filters.targetAudience) params.targetAudience = filters.targetAudience;
  if (filters.isActive !== undefined) params.isActive = filters.isActive;
  if (filters.onlyAvailable !== undefined) params.onlyAvailable = filters.onlyAvailable;
  if (filters.search?.trim()) params.search = filters.search.trim();

  const { data } = await adminApi.get<PaginatedPromotionsResponse>('/admin/promotions', {
    params,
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
