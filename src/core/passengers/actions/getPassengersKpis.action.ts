import { adminApi } from '../../api/adminApi';
import type {
  PassengerMetricsPeriod,
  PassengersKpisData,
  PassengersKpisResponse,
} from '../interfaces/passenger.interface';

export const getPassengersKpis = async (
  period: PassengerMetricsPeriod = '30d',
): Promise<PassengersKpisData> => {
  const { data } = await adminApi.get<PassengersKpisResponse>('/admin/passengers/kpis', {
    params: { period },
  });
  return data.data;
};
