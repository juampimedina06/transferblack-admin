export interface MerchantItem {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  category: string | null;
  logoUrl: string | null;
  address: string | null;
  description: string | null;
  taxId: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedMerchantsListResponse {
  data: MerchantItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface ListMerchantsFilters {
  page: number;
  limit: number;
  category?: string;
  isActive?: boolean;
  search?: string;
}

export interface CreateMerchantPayload {
  name: string;
  slug?: string;
  category: string;
  logoUrl?: string | null;
  address?: string | null;
  description?: string | null;
  taxId?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  isActive?: boolean;
}

export type UpdateMerchantPayload = Partial<CreateMerchantPayload>;

export interface RotateMerchantApiKeyResponse {
  merchantId: string;
  tenantId: string;
  apiKey: string;
}
