export interface PeriodSummaryParams {
  from?: string;
  to?: string;
  /** Codigo publico o UUID del viaje. */
  trip?: string;
}

export interface PeriodSummaryTripRow {
  id: string;
  public_code: string;
  status: string;
  kind: 'trip' | 'cancellation_penalty';
  booking_type: string;
  date: string | null;
  created_at: string;
  origin_address: string | null;
  destination_address: string | null;
  passenger: { name: string | null; email: string | null; phone: string | null } | null;
  third_party_name: string | null;
  driver: { name: string | null; plate: string | null } | null;
  company: { name: string; tax_id_type: string | null; tax_id: string | null } | null;
  payment_method: string | null;
  payment_status: string | null;
  amount: string;
  commission_percent: string | null;
  platform_amount: string | null;
  driver_amount: string | null;
  refunded_amount: string;
  refund_status: string | null;
}

export interface PeriodSummaryPaymentTotals {
  payment_method: string | null;
  trips_count: number;
  amount: string;
  platform_amount: string;
  driver_amount: string;
  refunded_amount: string;
  net_amount: string;
}

export interface PeriodSummaryTotals {
  trips_count: number;
  amount: string;
  platform_amount: string;
  driver_amount: string;
  refunded_amount: string;
  net_amount: string;
  by_payment_method: PeriodSummaryPaymentTotals[];
}

export interface PeriodSummary {
  period: { from: string; to: string; timezone: string } | null;
  trip_code: string | null;
  generated_at: string;
  currency: string;
  trips: PeriodSummaryTripRow[];
  totals: PeriodSummaryTotals;
}
