import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDriverDetail } from '../../../core/drivers/actions/getDriverDetail.action';
import { updateDocumentStatus } from '../../../core/drivers/actions/updateDocumentStatus.action';
import { grantDocumentGracePeriod } from '../../../core/drivers/actions/grantDocumentGracePeriod.action';
import { updateApplicationStatus } from '../../../core/drivers/actions/updateApplicationStatus.action';
import { scheduleMeeting } from '../../../core/drivers/actions/scheduleMeeting.action';
import { finalizeMeeting } from '../../../core/drivers/actions/finalizeMeeting.action';
import { rescheduleMeeting } from '../../../core/drivers/actions/rescheduleMeeting.action';

import type { DriverDetailResponse } from '../../../core/drivers/interfaces/driver-detail.interface';

import { extractApiErrorMessage } from '../../../core/api/adminApi';

export const useDriverDetail = (id: string) => {
  const queryClient = useQueryClient();

  const detailQuery = useQuery({
    queryKey: ['driver-detail', id],
    queryFn: () => getDriverDetail(id),
    enabled: !!id,
    refetchInterval: 4000,
  });

  const documentMutation = useMutation({
    mutationFn: ({ docId, status, reason }: { docId: string; status: 'approved' | 'rejected'; reason?: string }) =>
      updateDocumentStatus(docId, { status, rejectionReason: reason }),
    onMutate: async ({ docId, status, reason }) => {
      await queryClient.cancelQueries({ queryKey: ['driver-detail', id] });
      const previousDetail = queryClient.getQueryData<DriverDetailResponse>(['driver-detail', id]);

      if (previousDetail) {
        queryClient.setQueryData<DriverDetailResponse>(['driver-detail', id], {
          ...previousDetail,
          driverDocuments: previousDetail.driverDocuments.map(doc =>
            doc.id === docId ? { ...doc, status, rejectionReason: reason } : doc
          ),
          vehicleDocuments: previousDetail.vehicleDocuments.map(doc =>
            doc.id === docId ? { ...doc, status, rejectionReason: reason } : doc
          ),
        });
      }

      return { previousDetail };
    },
    onError: (error: unknown, _vars, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(['driver-detail', id], context.previousDetail);
      }
      alert(extractApiErrorMessage(error, 'Error al actualizar el documento'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
    },
  });

  const batchApproveDocumentsMutation = useMutation({
    mutationFn: async (docIds: string[]) => {
      const results = await Promise.allSettled(
        docIds.map((docId) => updateDocumentStatus(docId, { status: 'approved' })),
      );
      const approvedCount = results.filter((r) => r.status === 'fulfilled').length;
      const failedCount = results.length - approvedCount;
      if (approvedCount === 0 && failedCount > 0) {
        const firstRejected = results.find(
          (r): r is PromiseRejectedResult => r.status === 'rejected',
        );
        throw firstRejected?.reason ?? new Error('No se pudieron aprobar los documentos.');
      }
      return { approvedCount, failedCount };
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
    },
  });

  const gracePeriodMutation = useMutation({
    mutationFn: ({ docId, days }: { docId: string; days: number }) =>
      grantDocumentGracePeriod(docId, { days }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
    },
    onError: (error: unknown) => {
      alert(extractApiErrorMessage(error, 'Error al otorgar el plazo de gracia'));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ status, reason }: { status: 'approved' | 'rejected' | 'suspended', reason?: string }) =>
      updateApplicationStatus(id, { status, rejectionReason: reason }),
    onMutate: async ({ status, reason }) => {
      await queryClient.cancelQueries({ queryKey: ['driver-detail', id] });
      const previousDetail = queryClient.getQueryData<DriverDetailResponse>(['driver-detail', id]);

      if (previousDetail) {
        queryClient.setQueryData<DriverDetailResponse>(['driver-detail', id], {
          ...previousDetail,
          driverProfile: {
            ...previousDetail.driverProfile,
            approvalStatus: status,
            rejectionReason: reason || null,
          },
        });
      }

      return { previousDetail };
    },
    onError: (error: unknown, _vars, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(['driver-detail', id], context.previousDetail);
      }
      alert(extractApiErrorMessage(error, 'Error al actualizar el legajo'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: ({ scheduledAt, location }: { scheduledAt: string, location: string }) =>
      scheduleMeeting(id, { scheduledAt, location }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
    },
    onError: (error: unknown) => {
      alert(extractApiErrorMessage(error, 'Error al agendar la reunión'));
    }
  });

  const finalizeMeetingMutation = useMutation({
    mutationFn: ({ meetingId, status, adminNotes }: { meetingId: string, status: 'completed' | 'no_show' | 'cancelled', adminNotes?: string }) =>
      finalizeMeeting(meetingId, { status, adminNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
    },
    onError: (error: unknown) => {
      alert(extractApiErrorMessage(error, 'Error al cerrar la reunión'));
    }
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ meetingId, scheduledAt, location }: { meetingId: string, scheduledAt: string, location: string }) =>
      rescheduleMeeting(meetingId, { scheduledAt, location }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-detail', id] });
      alert('La reunión se reprogramó con éxito. El conductor será notificado.');
    },
    onError: (error: unknown) => {
      alert(extractApiErrorMessage(error, 'Error al reprogramar la reunión'));
    }
  });

  return {
    detailQuery,
    documentMutation,
    batchApproveDocumentsMutation,
    gracePeriodMutation,
    statusMutation,
    scheduleMutation,
    finalizeMeetingMutation,
    rescheduleMutation,
  };
};
