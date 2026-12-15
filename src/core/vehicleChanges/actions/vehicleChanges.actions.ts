import { adminApi } from '../../api/adminApi';
import type {
  ApproveVehicleChangeResponse,
  ListVehicleChangeRequestsResponse,
  RejectVehicleChangePayload,
  RejectVehicleChangeResponse,
  VehicleChangeRequestStatus,
} from '../interfaces/vehicle-change.interface';

interface ApiSuccessEnvelope<T> {
  status: 'success';
  data: T;
}

interface ListEnvelope extends ListVehicleChangeRequestsResponse {
  status: 'success';
}

export async function getVehicleChangeRequests(
  params: { status?: VehicleChangeRequestStatus; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<ListVehicleChangeRequestsResponse> {
  const { data } = await adminApi.get<ListEnvelope>('/admin/vehicle-change-requests', {
    params: {
      status: params.status ?? 'pending',
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
    signal,
  });

  return {
    data: data.data ?? [],
    pagination: data.pagination ?? {
      page: params.page ?? 1,
      pageSize: params.limit ?? 20,
      totalCount: 0,
      totalPages: 0,
    },
  };
}

export async function approveVehicleChangeRequest(
  vehicleId: string,
): Promise<ApproveVehicleChangeResponse> {
  const { data } = await adminApi.post<ApiSuccessEnvelope<ApproveVehicleChangeResponse>>(
    `/admin/vehicle-change-requests/${vehicleId}/approve`,
  );
  return data.data;
}

export async function rejectVehicleChangeRequest(
  vehicleId: string,
  payload: RejectVehicleChangePayload,
): Promise<RejectVehicleChangeResponse> {
  const { data } = await adminApi.post<ApiSuccessEnvelope<RejectVehicleChangeResponse>>(
    `/admin/vehicle-change-requests/${vehicleId}/reject`,
    payload,
  );
  return data.data;
}
