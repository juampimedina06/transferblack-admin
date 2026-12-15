import { adminApi } from '../../api/adminApi';
import type {
  AdminDangerReportsResponse,
  CreateRedZonePayload,
  DangerReportCategory,
  DangerReportStatus,
  DismissDangerReportResponse,
  ListRedZonesFilters,
  PromoteDangerReportPayload,
  PromoteDangerReportResponse,
  RedZone,
  UpdateRedZonePayload,
} from '../interfaces/red-zone.interface';

export async function getAdminRedZones(
  filters: ListRedZonesFilters = {},
  signal?: AbortSignal,
): Promise<RedZone[]> {
  const params: Record<string, string | boolean> = {};
  if (filters.isActive !== undefined) params.isActive = filters.isActive;
  if (filters.source) params.source = filters.source;
  if (filters.severity) params.severity = filters.severity;
  if (filters.policy) params.policy = filters.policy;
  if (filters.search?.trim()) params.search = filters.search.trim();

  const { data } = await adminApi.get<{ status: string; data: RedZone[] }>('/admin/red-zones', {
    params,
    signal,
  });
  return data.data ?? [];
}

export async function createAdminRedZone(payload: CreateRedZonePayload): Promise<RedZone> {
  const { data } = await adminApi.post<{ status: string; data: RedZone }>(
    '/admin/red-zones',
    payload,
  );
  return data.data;
}

export async function updateAdminRedZone(
  id: string,
  payload: UpdateRedZonePayload,
): Promise<RedZone> {
  const { data } = await adminApi.patch<{ status: string; data: RedZone }>(
    `/admin/red-zones/${id}`,
    payload,
  );
  return data.data;
}

export async function toggleAdminRedZone(id: string, isActive?: boolean): Promise<RedZone> {
  const body = isActive !== undefined ? { isActive } : {};
  const { data } = await adminApi.patch<{ status: string; data: RedZone }>(
    `/admin/red-zones/${id}/toggle`,
    body,
  );
  return data.data;
}

export async function deleteAdminRedZone(id: string): Promise<{ deleted: boolean }> {
  const { data } = await adminApi.delete<{ status: string; data: { deleted: boolean } }>(
    `/admin/red-zones/${id}`,
  );
  return data.data;
}

export async function getAdminDangerReports(
  filters: { status?: DangerReportStatus; category?: DangerReportCategory } = {},
  signal?: AbortSignal,
): Promise<AdminDangerReportsResponse> {
  const params: Record<string, string> = {};
  if (filters.status) params.status = filters.status;
  if (filters.category) params.category = filters.category;

  const { data } = await adminApi.get<{ status: string; data: AdminDangerReportsResponse }>(
    '/admin/danger-reports',
    { params, signal },
  );
  return data.data ?? { reports: [], clusters: [] };
}

export async function promoteDangerReport(
  reportId: string,
  payload: PromoteDangerReportPayload,
): Promise<PromoteDangerReportResponse> {
  const { data } = await adminApi.post<{ status: string; data: PromoteDangerReportResponse }>(
    `/admin/danger-reports/${reportId}/promote`,
    payload,
  );
  return data.data;
}

export async function dismissDangerReport(
  reportId: string,
  dismissCluster = true,
): Promise<DismissDangerReportResponse> {
  const { data } = await adminApi.post<{ status: string; data: DismissDangerReportResponse }>(
    `/admin/danger-reports/${reportId}/dismiss`,
    { dismissCluster },
  );
  return data.data;
}
