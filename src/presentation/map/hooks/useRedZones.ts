import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminRedZone,
  deleteAdminRedZone,
  dismissDangerReport,
  getAdminDangerReports,
  getAdminRedZones,
  promoteDangerReport,
  toggleAdminRedZone,
  updateAdminRedZone,
} from '../../../core/redZones/actions/redZones.actions';
import type {
  CreateRedZonePayload,
  DangerReportCategory,
  DangerReportStatus,
  ListRedZonesFilters,
  PromoteDangerReportPayload,
  UpdateRedZonePayload,
} from '../../../core/redZones/interfaces/red-zone.interface';

export const RED_ZONES_QUERY_KEY = ['admin-red-zones'] as const;
export const DANGER_REPORTS_QUERY_KEY = ['admin-danger-reports'] as const;

export function useRedZones(filters: ListRedZonesFilters = {}) {
  return useQuery({
    queryKey: [...RED_ZONES_QUERY_KEY, filters],
    queryFn: ({ signal }) => getAdminRedZones(filters, signal),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useDangerReports(
  filters: { status?: DangerReportStatus; category?: DangerReportCategory } = { status: 'active' },
) {
  return useQuery({
    queryKey: [...DANGER_REPORTS_QUERY_KEY, filters],
    queryFn: ({ signal }) => getAdminDangerReports(filters, signal),
    staleTime: 20_000,
    refetchInterval: 20_000,
  });
}

export function useRedZoneMutations() {
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: RED_ZONES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: DANGER_REPORTS_QUERY_KEY });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateRedZonePayload) => createAdminRedZone(payload),
    onSuccess: invalidateAll,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateRedZonePayload }) =>
      updateAdminRedZone(id, payload),
    onSuccess: invalidateAll,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive?: boolean }) =>
      toggleAdminRedZone(id, isActive),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminRedZone(id),
    onSuccess: invalidateAll,
  });

  const promoteMutation = useMutation({
    mutationFn: ({
      reportId,
      payload,
    }: {
      reportId: string;
      payload: PromoteDangerReportPayload;
    }) => promoteDangerReport(reportId, payload),
    onSuccess: invalidateAll,
  });

  const dismissMutation = useMutation({
    mutationFn: ({ reportId, dismissCluster = true }: { reportId: string; dismissCluster?: boolean }) =>
      dismissDangerReport(reportId, dismissCluster),
    onSuccess: invalidateAll,
  });

  return {
    createMutation,
    updateMutation,
    toggleMutation,
    deleteMutation,
    promoteMutation,
    dismissMutation,
  };
}
