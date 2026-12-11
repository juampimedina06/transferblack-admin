import { adminApi } from '../../api/adminApi';
import type {
  GenderReportsResponse,
  GetGenderReportsFilters,
} from '../interfaces/genderReport.interface';

export const getPassengerGenderReports = async (
  filters: GetGenderReportsFilters,
): Promise<GenderReportsResponse> => {
  const params: Record<string, string | number> = { page: filters.page, limit: filters.limit };
  if (filters.passenger_id) params.passenger_id = filters.passenger_id;
  const { data } = await adminApi.get<{ data: GenderReportsResponse }>(
    '/admin/passenger-gender-reports',
    { params },
  );
  return data.data;
};
