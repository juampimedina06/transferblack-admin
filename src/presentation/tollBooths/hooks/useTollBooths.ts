import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminTollBooth,
  deleteAdminTollBooth,
  getAdminTollBooths,
  updateAdminTollBooth,
} from '../../../core/tollBooths/actions/tollBooths.actions';
import type {
  CreateTollBoothPayload,
  ListTollBoothsFilters,
  UpdateTollBoothPayload,
} from '../../../core/tollBooths/interfaces/toll-booth.interface';

export const TOLL_BOOTHS_QUERY_KEY = ['admin-toll-booths'] as const;

export function useTollBooths(filters: ListTollBoothsFilters = {}) {
  return useQuery({
    queryKey: [...TOLL_BOOTHS_QUERY_KEY, filters],
    queryFn: ({ signal }) => getAdminTollBooths(filters, signal),
    staleTime: 30_000,
  });
}

export function useTollBoothMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: TOLL_BOOTHS_QUERY_KEY });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateTollBoothPayload) => createAdminTollBooth(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTollBoothPayload }) =>
      updateAdminTollBooth(id, payload),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAdminTollBooth(id),
    onSuccess: invalidate,
  });

  return {
    createMutation,
    updateMutation,
    deleteMutation,
  };
}
