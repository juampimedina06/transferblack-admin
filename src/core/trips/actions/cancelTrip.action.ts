import { adminApi } from '../../api/adminApi';

export type CancellationChargeMode = 'pro_rata' | 'waive';

export type CancellationSettlementMode =
  | 'mercado_pago_partial_refund'
  | 'mercado_pago_full_refund'
  | 'cash_passenger_debt'
  | 'corporate_charge'
  | 'none';

export interface CancellationPreview {
  cancellable: boolean;
  penalty_amount: string;
  refund_amount: string;
  refund_kind: string;
  refund_mode: 'automatic' | 'claim' | 'none';
  debt_amount?: string;
  company_charge_amount?: string;
  driver_compensation_amount?: string;
  settlement_mode?: CancellationSettlementMode;
  actual_distance_m?: number | null;
  actual_duration_s?: number | null;
  estimated_distance_m?: number;
  estimated_fare?: string | null;
  policy_code?: string;
  currency: string;
}

/** Que pasa si el admin cancela ahora (reintegro, penalidad, cobro proporcional), sin cancelar. */
export const getCancellationPreview = async (
  tripId: string,
  chargeMode?: CancellationChargeMode,
): Promise<CancellationPreview> => {
  const { data } = await adminApi.get<{ data: CancellationPreview }>(
    `/rides/${tripId}/cancellation-preview`,
    {
      params: chargeMode ? { charge_mode: chargeMode } : undefined,
    },
  );
  return data.data;
};

/** Cancela el viaje como admin. `reason_code` en minusculas y guiones bajos. */
export const cancelTrip = async (
  tripId: string,
  reasonCode: string,
  notes?: string,
  chargeMode?: CancellationChargeMode,
): Promise<void> => {
  await adminApi.post(`/rides/${tripId}/cancel`, {
    reason_code: reasonCode,
    ...(notes ? { notes } : {}),
    ...(chargeMode ? { charge_mode: chargeMode } : {}),
  });
};
