import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import {
  exportVoucherAuditCsvAction,
  getVoucherAuditAction,
  getVoucherKpisAction,
} from '../../../core/vouchers/actions/voucher-analytics.actions';
import type {
  VoucherAuditExportFilters,
  VoucherAuditFilters,
  VoucherKpisFilters,
} from '../../../core/vouchers/interfaces/voucher-analytics.interface';
import { getAdminPromotions } from '../../../core/promotions/actions/promotion.actions';
import type { PromotionTargetAudience } from '../../../core/promotions/interfaces/promotion.interface';

export const voucherAnalyticsQueryKeys = {
  all: ['voucher-analytics'] as const,
  kpis: (filters: VoucherKpisFilters) => ['voucher-analytics', 'kpis', filters] as const,
  audit: (filters: VoucherAuditFilters) => ['voucher-analytics', 'audit', filters] as const,
  promotionsSelector: (merchantId?: string, targetAudience?: PromotionTargetAudience) =>
    ['voucher-analytics', 'promotions-selector', merchantId ?? 'all', targetAudience ?? 'all'] as const,
};

export const useVoucherKpis = (filters: VoucherKpisFilters, enabled = true) => {
  return useQuery({
    queryKey: voucherAnalyticsQueryKeys.kpis(filters),
    queryFn: () => getVoucherKpisAction(filters),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
};

export const useVoucherAudit = (filters: VoucherAuditFilters, enabled = true) => {
  return useQuery({
    queryKey: voucherAnalyticsQueryKeys.audit(filters),
    queryFn: () => getVoucherAuditAction(filters),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
};

export const usePromotionsSelector = (
  merchantId?: string,
  targetAudience?: PromotionTargetAudience,
) => {
  return useQuery({
    queryKey: voucherAnalyticsQueryKeys.promotionsSelector(merchantId, targetAudience),
    queryFn: () =>
      getAdminPromotions({
        page: 1,
        limit: 100,
        merchantId: merchantId || undefined,
        targetAudience: targetAudience || undefined,
      }),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
};

export const useExportVoucherAuditCsv = () => {
  return useMutation({
    mutationFn: async (filters: VoucherAuditExportFilters) => {
      const result = await exportVoucherAuditCsvAction(filters);

      const url = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      return result;
    },
  });
};
