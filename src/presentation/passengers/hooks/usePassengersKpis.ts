import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getPassengersKpis } from '../../../core/passengers/actions/getPassengersKpis.action';
import type { PassengerMetricsPeriod } from '../../../core/passengers/interfaces/passenger.interface';

export const usePassengersKpis = (period: PassengerMetricsPeriod) => {
  return useQuery({
    queryKey: ['passengers-kpis', period],
    queryFn: () => getPassengersKpis(period),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  });
};
