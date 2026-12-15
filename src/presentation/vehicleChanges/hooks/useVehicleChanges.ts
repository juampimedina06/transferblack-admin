import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approveVehicleChangeRequest,
  getVehicleChangeRequests,
  rejectVehicleChangeRequest,
} from '../../../core/vehicleChanges/actions/vehicleChanges.actions';
import type {
  RejectVehicleChangePayload,
  VehicleChangeRequestStatus,
} from '../../../core/vehicleChanges/interfaces/vehicle-change.interface';

export const VEHICLE_CHANGES_QUERY_KEY = ['admin-vehicle-change-requests'] as const;

export function useVehicleChangeRequests(params: {
  status?: VehicleChangeRequestStatus;
  page?: number;
  limit?: number;
} = {}) {
  const normalized = {
    status: params.status ?? 'pending',
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };

  return useQuery({
    queryKey: [...VEHICLE_CHANGES_QUERY_KEY, normalized],
    queryFn: ({ signal }) => getVehicleChangeRequests(normalized, signal),
    staleTime: 20_000,
    refetchInterval: 30_000,
  });
}

export function useVehicleChangeMutations() {
  const queryClient = useQueryClient();

  const invalidateRelated = (driverId?: string) => {
    void queryClient.invalidateQueries({ queryKey: VEHICLE_CHANGES_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['drivers'] });
    if (driverId) {
      void queryClient.invalidateQueries({ queryKey: ['driver-detail', driverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver', driverId] });
    }
  };

  const approveMutation = useMutation({
    mutationFn: ({ vehicleId }: { vehicleId: string; driverId?: string }) =>
      approveVehicleChangeRequest(vehicleId),
    onSuccess: (_data, variables) => invalidateRelated(variables.driverId),
  });

  const rejectMutation = useMutation({
    mutationFn: ({
      vehicleId,
      payload,
    }: {
      vehicleId: string;
      driverId?: string;
      payload: RejectVehicleChangePayload;
    }) => rejectVehicleChangeRequest(vehicleId, payload),
    onSuccess: (_data, variables) => invalidateRelated(variables.driverId),
  });

  return {
    approveMutation,
    rejectMutation,
  };
}
