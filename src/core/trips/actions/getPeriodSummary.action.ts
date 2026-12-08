import { adminApi } from '../../api/adminApi';
import type { PeriodSummary, PeriodSummaryParams } from '../interfaces/periodSummary.interface';

export const getPeriodSummary = async (params: PeriodSummaryParams): Promise<PeriodSummary> => {
  const response = await adminApi.get<{ data: PeriodSummary }>('/admin/reports/period-summary', { params });
  return response.data.data;
};
