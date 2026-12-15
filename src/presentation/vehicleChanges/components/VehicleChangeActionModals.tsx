import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import {
  VEHICLE_CHANGE_DOC_LABELS,
  type RejectedVehicleDocumentInput,
  type RejectVehicleChangePayload,
  type VehicleChangeDocumentType,
  type VehicleChangeRequestItem,
} from '../../../core/vehicleChanges/interfaces/vehicle-change.interface';

interface ApproveModalProps {
  request: VehicleChangeRequestItem | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  isActiveTripConflict: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ApproveVehicleChangeModal: React.FC<ApproveModalProps> = ({
  request,
  isSubmitting,
  errorMessage,
  isActiveTripConflict,
  onConfirm,
  onClose,
}) => {
  if (!request) return null;

  const { driver, currentActiveVehicle, requestedVehicle, aiAlerts } = request;

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="approve-vehicle-change-title"
    >
      <div className="tb-admin-card w-full max-w-lg rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 id="approve-vehicle-change-title" className="text-base font-bold text-gray-900 dark:text-white">
                Confirmar cambio de vehículo
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Conductor: <strong className="text-gray-800 dark:text-gray-200">{driver.fullName || 'Sin nombre'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary of swap */}
        <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.03] p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-gray-500 dark:text-gray-400">Unidad anterior (se archivará)</span>
            <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
              {currentActiveVehicle
                ? `${currentActiveVehicle.brand} ${currentActiveVehicle.model} · ${currentActiveVehicle.plate.toUpperCase()}`
                : 'Sin unidad previa'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-gray-500 dark:text-gray-400">Nueva unidad activa</span>
            <span className="font-mono font-bold text-amber-700 dark:text-champagne-gold">
              {requestedVehicle.brand} {requestedVehicle.model} · {requestedVehicle.plate.toUpperCase()}
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-200/70 dark:border-white/10">
            Se aprobarán los documentos adjuntos, se sincronizará la póliza de seguro en el legajo y se notificará al conductor.
          </p>
        </div>

        {/* AI alerts caution */}
        {aiAlerts.length > 0 && !isActiveTripConflict && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              Esta solicitud tiene <strong>{aiAlerts.length} alerta(s) de pre-validación IA</strong>. Verificá los
              documentos antes de confirmar.
            </span>
          </div>
        )}

        {/* Active trip conflict callout (409 DRIVER_HAS_ACTIVE_TRIP) */}
        {isActiveTripConflict && (
          <div className="rounded-xl border border-amber-400/70 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/15 p-3.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
              <Car className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>El conductor está en un viaje activo ahora</span>
            </div>
            <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
              Por seguridad operativa no se puede reemplazar la unidad mientras hay un traslado en curso. Esperá a que
              finalice el viaje y tocá <strong>Reintentar aprobación</strong>.
            </p>
          </div>
        )}

        {/* Generic error */}
        {errorMessage && !isActiveTripConflict && (
          <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="tb-btn-rhodium rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="tb-btn-electrum inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Aprobando...
              </>
            ) : isActiveTripConflict ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                Reintentar aprobación
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aprobar cambio de vehículo
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const rejectFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Ingresá un motivo de rechazo de al menos 3 caracteres.')
    .max(1000, 'El motivo no puede superar los 1000 caracteres.'),
});

type RejectFormValues = z.infer<typeof rejectFormSchema>;

interface RejectModalProps {
  request: VehicleChangeRequestItem | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onConfirm: (payload: RejectVehicleChangePayload) => void;
  onClose: () => void;
}

function buildInitialSelectedDocs(
  request: VehicleChangeRequestItem,
): Record<string, { checked: boolean; reason: string }> {
  const initialDocs: Record<string, { checked: boolean; reason: string }> = {};
  for (const doc of request.documents) {
    const alertsForDoc = request.aiAlerts.filter((a) => a.documentType === doc.documentType);
    initialDocs[doc.id] = {
      checked: alertsForDoc.length > 0,
      reason: alertsForDoc.map((a) => a.message).join(' · '),
    };
  }
  return initialDocs;
}

const RejectVehicleChangeModalInner: React.FC<{
  request: VehicleChangeRequestItem;
  isSubmitting: boolean;
  errorMessage: string | null;
  onConfirm: (payload: RejectVehicleChangePayload) => void;
  onClose: () => void;
}> = ({ request, isSubmitting, errorMessage, onConfirm, onClose }) => {
  const [selectedDocs, setSelectedDocs] = useState(() => buildInitialSelectedDocs(request));

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RejectFormValues>({
    resolver: zodResolver(rejectFormSchema),
    defaultValues: {
      reason:
        request.aiAlerts.length > 0
          ? request.aiAlerts.map((a) => a.message).slice(0, 2).join(' · ')
          : '',
    },
  });

  const toggleDoc = (docId: string) => {
    setSelectedDocs((prev) => ({
      ...prev,
      [docId]: {
        checked: !prev[docId]?.checked,
        reason: prev[docId]?.reason ?? '',
      },
    }));
  };

  const updateDocReason = (docId: string, reason: string) => {
    setSelectedDocs((prev) => ({
      ...prev,
      [docId]: {
        checked: prev[docId]?.checked ?? true,
        reason,
      },
    }));
  };

  const handleFormSubmit = (values: RejectFormValues) => {
    const rejectedDocuments: RejectedVehicleDocumentInput[] = [];
    for (const doc of request.documents) {
      const state = selectedDocs[doc.id];
      if (state?.checked) {
        rejectedDocuments.push({
          documentId: doc.id,
          documentType: doc.documentType as VehicleChangeDocumentType,
          reason: state.reason.trim() || values.reason.trim(),
        });
      }
    }

    const payload: RejectVehicleChangePayload = {
      reason: values.reason.trim(),
      ...(rejectedDocuments.length > 0 ? { rejectedDocuments } : {}),
    };

    onConfirm(payload);
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-vehicle-change-title"
    >
      <div className="tb-admin-card w-full max-w-lg rounded-2xl p-6 space-y-4 max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 id="reject-vehicle-change-title" className="text-base font-bold text-gray-900 dark:text-white">
                Rechazar cambio de vehículo
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {request.requestedVehicle.brand} {request.requestedVehicle.model} ({request.requestedVehicle.plate.toUpperCase()}) · La unidad actual del conductor seguirá activa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          id="reject-vehicle-change-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin"
        >
          {errorMessage && (
            <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
              {errorMessage}
            </div>
          )}

          <div>
            <label htmlFor="vc-reject-reason" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Motivo general del rechazo *
            </label>
            <textarea
              id="vc-reject-reason"
              rows={3}
              placeholder="Explicá claramente qué debe corregir el conductor..."
              {...register('reason')}
              className="w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none resize-none"
            />
            {errors.reason && (
              <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{errors.reason.message}</p>
            )}
          </div>

          {request.documents.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Documentos con observaciones (opcional)
              </span>
              <div className="space-y-2">
                {request.documents.map((doc) => {
                  const state = selectedDocs[doc.id] ?? { checked: false, reason: '' };
                  const label = VEHICLE_CHANGE_DOC_LABELS[doc.documentType] ?? doc.documentType;
                  return (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] p-3 space-y-2"
                    >
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-800 dark:text-gray-200">
                        <input
                          type="checkbox"
                          checked={state.checked}
                          onChange={() => toggleDoc(doc.id)}
                          className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                        />
                        <span>{label}</span>
                      </label>
                      {state.checked && (
                        <input
                          type="text"
                          value={state.reason}
                          onChange={(e) => updateDocReason(doc.id, e.target.value)}
                          placeholder="Observación específica para este documento..."
                          className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </form>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-200 dark:border-white/10">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="tb-btn-rhodium rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="reject-vehicle-change-form"
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Rechazando...
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" />
                Confirmar rechazo
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export const RejectVehicleChangeModal: React.FC<RejectModalProps> = ({
  request,
  isSubmitting,
  errorMessage,
  onConfirm,
  onClose,
}) => {
  if (!request) return null;
  return (
    <RejectVehicleChangeModalInner
      key={request.vehicleId}
      request={request}
      isSubmitting={isSubmitting}
      errorMessage={errorMessage}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
};
