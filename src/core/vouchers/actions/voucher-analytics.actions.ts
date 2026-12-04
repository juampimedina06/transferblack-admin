import axios from 'axios';
import { adminApi } from '../../api/adminApi';
import type {
  VoucherAuditExportFilters,
  VoucherAuditFilters,
  VoucherAuditResponse,
  VoucherKpisFilters,
  VoucherKpisResponse,
} from '../interfaces/voucher-analytics.interface';

function buildQueryParams(filters: Record<string, string | number | undefined>): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      params[key] = value;
    }
  }
  return params;
}

export const getVoucherKpisAction = async (
  filters: VoucherKpisFilters = {},
): Promise<VoucherKpisResponse> => {
  const params = buildQueryParams({
    from: filters.from,
    to: filters.to,
    merchantId: filters.merchantId,
    promotionId: filters.promotionId,
    targetAudience: filters.targetAudience,
  });

  const { data } = await adminApi.get<VoucherKpisResponse>('/admin/vouchers/kpis', { params });
  return data;
};

export const getVoucherAuditAction = async (
  filters: VoucherAuditFilters = {},
): Promise<VoucherAuditResponse> => {
  const params = buildQueryParams({
    page: filters.page ?? 1,
    limit: filters.limit ?? 20,
    from: filters.from,
    to: filters.to,
    merchantId: filters.merchantId,
    promotionId: filters.promotionId,
    targetAudience: filters.targetAudience,
    status: filters.status,
    search: filters.search?.trim() || undefined,
  });

  const { data } = await adminApi.get<VoucherAuditResponse>('/admin/vouchers/audit', { params });
  return data;
};

export interface ExportVoucherAuditCsvResult {
  blob: Blob;
  filename: string;
  truncated: boolean;
}

function parseFilenameFromContentDisposition(header: string | undefined): string {
  const fallback = `vouchers-audit-${new Date().toISOString().slice(0, 10)}.csv`;
  if (!header) return fallback;

  const utf8Match = header.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replace(/["/\\]/g, '');
    } catch {
      return fallback;
    }
  }

  const asciiMatch = header.match(/filename="?([^";\r\n]+)"?/i);
  if (asciiMatch?.[1]) {
    return asciiMatch[1].trim().replace(/["/\\]/g, '') || fallback;
  }

  return fallback;
}

export const exportVoucherAuditCsvAction = async (
  filters: VoucherAuditExportFilters = {},
): Promise<ExportVoucherAuditCsvResult> => {
  const params = buildQueryParams({
    from: filters.from,
    to: filters.to,
    merchantId: filters.merchantId,
    promotionId: filters.promotionId,
    targetAudience: filters.targetAudience,
    status: filters.status,
    search: filters.search?.trim() || undefined,
  });

  try {
    const response = await adminApi.get<Blob>('/admin/vouchers/audit/export', {
      params,
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'] as string | undefined;
    const truncatedHeader = response.headers['x-export-truncated'] as string | undefined;

    return {
      blob: response.data,
      filename: parseFilenameFromContentDisposition(contentDisposition),
      truncated: String(truncatedHeader).toLowerCase() === 'true',
    };
  } catch (error) {
    // When responseType is 'blob', Axios wraps JSON error bodies inside a Blob.
    // Decode it so callers can display the real backend error message.
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text) as {
          error?: { message?: string };
          message?: string;
        };
        const msg = parsed?.error?.message || parsed?.message;
        if (msg) {
          throw new Error(msg);
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
          throw parseErr;
        }
      }
    }
    throw error;
  }
};
