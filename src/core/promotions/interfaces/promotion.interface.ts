export type PromotionDiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';
export type PromotionTargetAudience = 'PASSENGER' | 'DRIVER' | 'BOTH';

export interface PromotionRulesJson {
  minTripsCompleted?: number;
  activityWindowDays?: number;
  minTripsLast15Days?: number;
  minTripsLast30Days?: number;
  minActivitiesInWindow?: {
    count: number;
    windowDays: number;
  };
  activityLabel?: {
    singular: string;
    plural: string;
  };
  minFareAmount?: number;
  daysOfWeek?: number[];
  timeWindow?: {
    start: string;
    end: string;
  };
  serviceTypeCodes?: string[];
  firstTripOnly?: boolean;
  [key: string]: unknown;
}

export interface MerchantOption {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  category: string | null;
  logoUrl: string | null;
  address: string | null;
  isActive: boolean;
}

export interface PaginatedMerchantsResponse {
  data: MerchantOption[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface PromotionItem {
  id: string;
  tenantId: string;
  merchantId: string;
  title: string;
  description: string | null;
  discountType: PromotionDiscountType;
  targetAudience?: PromotionTargetAudience;
  discountValue: string;
  maxDiscountAmount: string | null;
  voucherTtlMinutes: number;
  maxTotalEmissions: number | null;
  issuedCount: number;
  remainingStock: number | null;
  maxPerUser: number | null;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  terms: string | null;
  rulesJson: PromotionRulesJson | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedPromotionsResponse {
  data: PromotionItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface ListPromotionsFilters {
  page: number;
  limit: number;
  merchantId?: string;
  discountType?: PromotionDiscountType;
  targetAudience?: PromotionTargetAudience;
  isActive?: boolean;
  onlyAvailable?: boolean;
  search?: string;
}

export interface CreatePromotionPayload {
  merchantId: string;
  title: string;
  description?: string | null;
  discountType: PromotionDiscountType;
  targetAudience?: PromotionTargetAudience;
  discountValue: number;
  maxDiscountAmount?: number | null;
  validFrom: string;
  validUntil: string;
  voucherTtlMinutes: number;
  maxTotalEmissions?: number | null;
  maxPerUser?: number | null;
  rulesJson?: PromotionRulesJson | null;
  isActive?: boolean;
  terms?: string | null;
}

export type UpdatePromotionPayload = Partial<Omit<CreatePromotionPayload, 'merchantId'>>;

export type PromotionComputedStatus = 'active' | 'paused' | 'scheduled' | 'ended';

export function getPromotionComputedStatus(promo: PromotionItem, now = new Date()): PromotionComputedStatus {
  const validFrom = new Date(promo.validFrom);
  const validUntil = new Date(promo.validUntil);

  if (validUntil.getTime() <= now.getTime()) {
    return 'ended';
  }
  if (!promo.isActive) {
    return 'paused';
  }
  if (validFrom.getTime() > now.getTime()) {
    return 'scheduled';
  }
  return 'active';
}
