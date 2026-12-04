import { adminApi } from '../../api/adminApi';
import type {
  CreateMerchantPayload,
  ListMerchantsFilters,
  MerchantItem,
  PaginatedMerchantsListResponse,
  RotateMerchantApiKeyResponse,
  UpdateMerchantPayload,
} from '../interfaces/merchant.interface';

export const getAdminMerchants = async (
  filters: ListMerchantsFilters,
): Promise<PaginatedMerchantsListResponse> => {
  const params: Record<string, string | number | boolean> = {
    page: Math.max(1, filters.page),
    limit: filters.limit,
  };
  if (filters.category?.trim()) params.category = filters.category.trim();
  if (filters.isActive !== undefined) params.isActive = filters.isActive;
  if (filters.search?.trim()) params.search = filters.search.trim();

  const { data } = await adminApi.get<PaginatedMerchantsListResponse>('/admin/merchants', {
    params,
  });
  return data;
};

export const createAdminMerchant = async (
  payload: CreateMerchantPayload,
): Promise<MerchantItem> => {
  const { data } = await adminApi.post<{ data: MerchantItem }>('/admin/merchants', payload);
  return data.data;
};

export const updateAdminMerchant = async (
  merchantId: string,
  payload: UpdateMerchantPayload,
): Promise<MerchantItem> => {
  const { data } = await adminApi.patch<{ data: MerchantItem }>(
    `/admin/merchants/${merchantId}`,
    payload,
  );
  return data.data;
};

export const deactivateAdminMerchant = async (merchantId: string): Promise<MerchantItem> => {
  const { data } = await adminApi.delete<{ data: MerchantItem }>(
    `/admin/merchants/${merchantId}`,
  );
  return data.data;
};

export const uploadAdminMerchantLogo = async (
  merchantId: string,
  file: File,
): Promise<MerchantItem> => {
  const formData = new FormData();
  formData.append('logo', file);

  const { data } = await adminApi.post<{ data: MerchantItem }>(
    `/admin/merchants/${merchantId}/logo`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  );
  return data.data;
};

export const rotateAdminMerchantApiKey = async (
  merchantId: string,
): Promise<RotateMerchantApiKeyResponse> => {
  const { data } = await adminApi.post<{ data: RotateMerchantApiKeyResponse }>(
    `/admin/merchants/${merchantId}/api-key`,
  );
  return data.data;
};
