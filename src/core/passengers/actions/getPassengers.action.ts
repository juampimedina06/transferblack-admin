import { adminApi } from '../../api/adminApi';
import type {
  GetPassengersFilters,
  PaginatedPassengersResponse,
} from '../interfaces/passenger.interface';

export const getPassengers = async (
  filters: GetPassengersFilters,
): Promise<PaginatedPassengersResponse> => {
  const params: Record<string, string | number> = {
    page: Math.max(1, filters.page),
    limit: filters.limit,
  };
  if (filters.status) params.status = filters.status;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.order) params.order = filters.order;
  if (filters.sortBy) params.sortBy = filters.sortBy;
  if (filters.period) params.period = filters.period;
  if (filters.tier) params.tier = filters.tier;
  if (filters.minTrips !== undefined && filters.minTrips >= 0) {
    params.minTrips = filters.minTrips;
  }

  const { data } = await adminApi.get<PaginatedPassengersResponse>('/admin/passengers', {
    params,
  });
  return data;
};
