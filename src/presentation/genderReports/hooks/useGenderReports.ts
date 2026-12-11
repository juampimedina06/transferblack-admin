import { useQuery } from '@tanstack/react-query';
import { getPassengerGenderReports } from '../../../core/genderReports/actions/getPassengerGenderReports.action';
import type { GetGenderReportsFilters } from '../../../core/genderReports/interfaces/genderReport.interface';

export const useGenderReports = (filters: GetGenderReportsFilters) =>
  useQuery({
    queryKey: ['passenger-gender-reports', filters],
    queryFn: () => getPassengerGenderReports(filters),
    staleTime: 1000 * 30,
  });
