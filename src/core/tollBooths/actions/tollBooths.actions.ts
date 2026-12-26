import { adminApi } from '../../api/adminApi';
import type {
  CreateTollBoothPayload,
  ListTollBoothsFilters,
  TollBooth,
  UpdateTollBoothPayload,
} from '../interfaces/toll-booth.interface';

interface TollBoothListEnvelope {
  data: TollBooth[];
}

interface TollBoothItemEnvelope {
  data: TollBooth;
}

export async function getAdminTollBooths(
  filters: ListTollBoothsFilters = {},
  signal?: AbortSignal,
): Promise<TollBooth[]> {
  const params: Record<string, string> = {};
  if (filters.is_active !== undefined) {
    params.is_active = String(filters.is_active);
  }
  const { data } = await adminApi.get<TollBoothListEnvelope>('/admin/toll-booths', {
    params,
    signal,
  });
  return data.data ?? [];
}

export async function createAdminTollBooth(payload: CreateTollBoothPayload): Promise<TollBooth> {
  const { data } = await adminApi.post<TollBoothItemEnvelope>('/admin/toll-booths', payload);
  return data.data;
}

export async function updateAdminTollBooth(
  id: string,
  payload: UpdateTollBoothPayload,
): Promise<TollBooth> {
  const { data } = await adminApi.patch<TollBoothItemEnvelope>(`/admin/toll-booths/${id}`, payload);
  return data.data;
}

export async function deleteAdminTollBooth(id: string): Promise<void> {
  await adminApi.delete(`/admin/toll-booths/${id}`);
}
