import type { PromotionTargetAudience } from '../../promotions/interfaces/promotion.interface';

export type VoucherStatus = 'ISSUED' | 'REDEEMED' | 'EXPIRED' | 'CANCELLED';

export interface VoucherKpiMetrics {
  totalIssued: number;
  totalRedeemed: number;
  totalExpired: number;
  totalCancelled: number;
  totalActiveIssued: number;
  conversionRatePercent: number;
}

export interface VoucherMerchantKpi extends VoucherKpiMetrics {
  merchantId: string;
  merchantName: string;
  merchantCategory: string | null;
}

export interface VoucherPromotionKpi extends VoucherKpiMetrics {
  promotionId: string;
  promotionTitle: string;
  merchantId: string;
  merchantName: string;
}

export interface VoucherRedemptionLogsSummary {
  totalAttempts: number;
  successfulRedemptions: number;
  rejectedAttempts: number;
}

export interface VoucherKpisData {
  tenantId: string;
  filters: {
    from: string | null;
    to: string | null;
    merchantId: string | null;
    promotionId: string | null;
    targetAudience?: PromotionTargetAudience | null;
  };
  summary: VoucherKpiMetrics;
  redemptionLogs: VoucherRedemptionLogsSummary;
  byMerchant: VoucherMerchantKpi[];
  byPromotion: VoucherPromotionKpi[];
}

export interface VoucherKpisResponse {
  data: VoucherKpisData;
}

export interface VoucherAuditItem {
  id: string;
  code: string;
  status: VoucherStatus;
  issuedAt: string;
  expiresAt: string;
  redeemedAt: string | null;
  cancelledAt: string | null;
  user: {
    id: string;
    email: string | null;
  } | null;
  merchant: {
    id: string;
    name: string;
    slug: string;
    category: string | null;
  };
  promotion: {
    id: string;
    title: string;
    discountType: string;
    discountValue: string;
    targetAudience?: PromotionTargetAudience;
  };
}

export interface VoucherAuditPagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface VoucherAuditResponse {
  data: VoucherAuditItem[];
  pagination: VoucherAuditPagination;
}

export interface VoucherKpisFilters {
  from?: string;
  to?: string;
  merchantId?: string;
  promotionId?: string;
  targetAudience?: PromotionTargetAudience;
}

export interface VoucherAuditFilters extends VoucherKpisFilters {
  page?: number;
  limit?: number;
  status?: VoucherStatus;
  search?: string;
}

export interface VoucherAuditExportFilters extends VoucherKpisFilters {
  status?: VoucherStatus;
  search?: string;
}

/**
 * Computes the effective voucher status for display.
 * Matches backend SQL semantics where `ISSUED` vouchers past `expiresAt`
 * are counted and filtered as `EXPIRED`.
 */
export function getEffectiveVoucherStatus(
  item: Pick<VoucherAuditItem, 'status' | 'expiresAt'>,
  now: Date = new Date(),
): VoucherStatus {
  if (item.status === 'ISSUED') {
    const expiresMs = new Date(item.expiresAt).getTime();
    if (!Number.isNaN(expiresMs) && expiresMs <= now.getTime()) {
      return 'EXPIRED';
    }
  }
  return item.status;
}
