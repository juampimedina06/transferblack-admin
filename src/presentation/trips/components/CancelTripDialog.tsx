import React, { useState } from 'react';
import { AlertTriangle, Clock, Loader2, Route, X } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  cancelTrip,
  getCancellationPreview,
  type CancellationChargeMode,
  type CancellationPreview,
} from '../../../core/trips/actions/cancelTrip.action';
import type { TripStatus } from '../../../core/trips/interfaces/trip.interface';
import { extractApiErrorMessage } from '../../../core/api/adminApi';

const REASONS: { code: string; label: string }[] = [
  { code: 'admin_passenger_request', label: 'El pasajero lo pidió por teléfono' },
  { code: 'admin_no_driver', label: 'No hay conductores disponibles' },
  { code: 'admin_driver_issue', label: 'Problema con el conductor o el vehículo' },
  { code: 'admin_duplicate', label: 'Viaje duplicado o de prueba' },
  { code: 'admin_other', label: 'Otro motivo' },
];

const REFUND_MODE_TEXT: Record<CancellationPreview['refund_mode'], string> = {
  automatic: 'El reintegro a Mercado Pago es automático.',
  claim: 'El reintegro queda como reclamo: se resuelve a mano en "Reclamos de reembolso".',
  none: 'No hay nada que reintegrar.',
};

const money = (amount: string, currency: string) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(
    Number(amount),
  );

const formatKm = (meters?: number | null) => {
  if (meters == null || meters < 0) return null;
  return `${(meters / 1000).toLocaleString('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} km`;
};

const formatMin = (seconds?: number | null) => {
  if (seconds == null || seconds < 0) return null;
  return `${Math.max(1, Math.round(seconds / 60))} min`;
};

interface CancelTripDialogProps {
  tripId: string;
  publicCode: string;
  tripStatus?: TripStatus;
  onClose: () => void;
}

/** Cancelar un viaje desde el panel: motivo, criterio de cobro si está en curso y confirmación. */
export const CancelTripDialog: React.FC<CancelTripDialogProps> = ({
  tripId,
  publicCode,
  tripStatus,
  onClose,
}) => {
  const queryClient = useQueryClient();
  const isInProgress = tripStatus === 'in_progress';

  const [chargeMode, setChargeMode] = useState<CancellationChargeMode>('pro_rata');
  const [reason, setReason] = useState(REASONS[0]!.code);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const previewQuery = useQuery({
    queryKey: ['trip-cancellation-preview', tripId, isInProgress ? chargeMode : 'default'],
    queryFn: () => getCancellationPreview(tripId, isInProgress ? chargeMode : undefined),
    staleTime: 0,
    retry: false,
  });

  const preview = previewQuery.data ?? null;
  const isLoadingPreview = previewQuery.isLoading || previewQuery.isFetching;
  const previewError = previewQuery.isError
    ? extractApiErrorMessage(previewQuery.error, 'No pudimos calcular la cancelación.')
    : null;

  const submit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await cancelTrip(
        tripId,
        reason,
        notes.trim() || undefined,
        isInProgress ? chargeMode : undefined,
      );
      await queryClient.invalidateQueries();
      onClose();
    } catch (error) {
      setSubmitError(extractApiErrorMessage(error, 'No pudimos cancelar el viaje.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const refund = preview ? Number(preview.refund_amount) : 0;
  const penalty = preview ? Number(preview.penalty_amount) : 0;
  const driverComp = preview?.driver_compensation_amount
    ? Number(preview.driver_compensation_amount)
    : 0;
  const passengerDebt = preview?.debt_amount ? Number(preview.debt_amount) : 0;
  const companyCharge = preview?.company_charge_amount ? Number(preview.company_charge_amount) : 0;
  const actualKm = formatKm(preview?.actual_distance_m);
  const estimatedKm = formatKm(preview?.estimated_distance_m);
  const actualMin = formatMin(preview?.actual_duration_s);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="tb-admin-card w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-white/10">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Cancelar viaje {publicCode}
            </h2>
            {isInProgress && (
              <p className="text-xs text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                Viaje en curso — elegí si cobrar el tramo transcurrido o bonificarlo.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-white"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm max-h-[75vh] overflow-y-auto scrollbar-thin">
          {/* Selector de criterio de cobro cuando el viaje está in_progress */}
          {isInProgress && (
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Criterio de cobro
              </span>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setChargeMode('pro_rata')}
                  className={`text-left rounded-xl border p-3 transition-all ${
                    chargeMode === 'pro_rata'
                      ? 'border-champagne-gold bg-amber-50/70 dark:bg-champagne-gold/15 text-gray-900 dark:text-white'
                      : 'border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.03] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">
                      Cobrar tramo transcurrido (proporcional)
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-champagne-gold">
                      Recomendado
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Liquida el viaje cobrando al pasajero/empresa lo recorrido y compensando al conductor.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setChargeMode('waive')}
                  className={`text-left rounded-xl border p-3 transition-all ${
                    chargeMode === 'waive'
                      ? 'border-red-400 dark:border-red-500/60 bg-red-50/70 dark:bg-red-500/10 text-gray-900 dark:text-white'
                      : 'border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.03] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="block text-xs font-bold">
                    Bonificar / Cancelar sin cargo ($0)
                  </span>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Exime el cobro al pasajero (reembolso 100% si aplica) para casos de fuerza mayor o reclamo validado.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Previsualización financiera y de recorrido */}
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-2">
            {isLoadingPreview && (
              <p className="flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Calculando qué pasa con el pago...
              </p>
            )}
            {!isLoadingPreview && previewError && <p>{previewError}</p>}
            {!isLoadingPreview && preview && (
              <>
                <p className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" /> Qué va a pasar
                </p>

                {isInProgress && (actualKm || actualMin) && (
                  <div className="flex flex-wrap items-center gap-3 rounded-lg bg-white/70 dark:bg-black/25 px-2.5 py-2 text-[11px] font-medium text-gray-800 dark:text-gray-200">
                    {actualKm && (
                      <span className="inline-flex items-center gap-1">
                        <Route className="w-3.5 h-3.5 text-champagne-gold" />
                        Recorrido: <strong>{actualKm}</strong>
                        {estimatedKm ? ` (de ${estimatedKm})` : ''}
                      </span>
                    )}
                    {actualMin && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-champagne-gold" />
                        Tiempo: <strong>{actualMin}</strong>
                      </span>
                    )}
                  </div>
                )}

                <p>Se avisa al pasajero y al conductor. Si tiene conductor asignado, queda libre.</p>

                <div className="space-y-1 pt-1 border-t border-amber-200/70 dark:border-amber-800/50">
                  {penalty > 0 ? (
                    <p>
                      Monto proporcional a cobrar:{' '}
                      <strong>{money(preview.penalty_amount, preview.currency)}</strong>
                      {preview.estimated_fare
                        ? ` (cotizado: ${money(preview.estimated_fare, preview.currency)})`
                        : ''}
                      .
                    </p>
                  ) : (
                    <p>
                      Cargo al pasajero: <strong>$ 0,00</strong>.
                    </p>
                  )}

                  {passengerDebt > 0 && (
                    <p>
                      Saldo pendiente en cuenta del pasajero (efectivo):{' '}
                      <strong>{money(preview.debt_amount!, preview.currency)}</strong>.
                    </p>
                  )}

                  {companyCharge > 0 && (
                    <p>
                      Cargo a cuenta corporativa:{' '}
                      <strong>{money(preview.company_charge_amount!, preview.currency)}</strong>.
                    </p>
                  )}

                  {driverComp > 0 && (
                    <p>
                      Compensación estimada al conductor:{' '}
                      <strong>{money(preview.driver_compensation_amount!, preview.currency)}</strong>.
                    </p>
                  )}

                  <p>
                    {refund > 0
                      ? `Reintegro: ${money(preview.refund_amount, preview.currency)}. ${REFUND_MODE_TEXT[preview.refund_mode]}`
                      : REFUND_MODE_TEXT.none}
                  </p>
                </div>
              </>
            )}
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Motivo</span>
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-neutral-900 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
            >
              {REASONS.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              Nota (opcional)
            </span>
            <textarea
              value={notes}
              maxLength={500}
              rows={2}
              onChange={(event) => setNotes(event.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-neutral-900 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none resize-none"
            />
          </label>

          {submitError && <p className="text-xs text-red-600 dark:text-red-400">{submitError}</p>}
        </div>

        <div className="flex justify-end gap-2 p-5 border-t border-gray-100 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="tb-btn-rhodium rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Volver
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isSubmitting || isLoadingPreview || Boolean(previewError) || !preview}
            className="rounded-full px-4 py-2 text-xs font-bold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {isSubmitting
              ? 'Cancelando...'
              : isInProgress && chargeMode === 'pro_rata'
                ? 'Cancelar y liquidar tramo'
                : 'Cancelar viaje'}
          </button>
        </div>
      </div>
    </div>
  );
};
