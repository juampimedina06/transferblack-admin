export type WalletLedgerEntryType =
  | 'trip_earning'
  | 'trip_commission_debt'
  | 'trip_refund'
  | 'trip_chargeback'
  | 'debt_settlement'
  | 'cancellation_compensation'
  | 'passenger_debt_settlement'
  | 'corporate_trip_charge'
  | 'manual_adjustment'
  | 'payout';

export interface DriverWalletBreakdown {
  trip_earnings: string;
  cash_commission_debt: string;
  refunds: string;
  settlements: string;
  adjustments: string;
  paid_out: string;
}

export interface DriverWalletSummary {
  currency: string;
  balance: string;
  available_balance: string;
  breakdown: DriverWalletBreakdown;
  pending_payout: {
    id: string;
    amount: string;
    status: string;
    requested_at: string;
  } | null;
  debt_limit: string;
  debt_amount?: string;
  debt_warning_threshold?: string;
  is_debt_blocked?: boolean;
  debt_blocked_at?: string | null;
  can_accept_trips: boolean;
  is_cash_restricted: boolean;
  last_entry_at: string | null;
}

export interface DriverWalletTransaction {
  id: string;
  entry_group_id: string;
  entry_type: WalletLedgerEntryType | string;
  amount: string;
  currency: string;
  trip_id: string | null;
  payment_id: string | null;
  payout_request_id: string | null;
  commission_percent: string | null;
  notes: string | null;
  created_at: string;
}

export interface DriverDebtEventItem {
  id: string;
  action: 'blocked' | 'unblocked' | 'block_pending' | 'warning_sent' | string;
  reason: string;
  debt_amount: string;
  debt_limit: string;
  actor: 'system' | 'admin' | 'webhook' | string;
  actor_user_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface DriverDebtPaymentItem {
  id: string;
  amount: string;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired' | 'cancelled' | string;
  checkout_url: string | null;
  external_reference: string;
  provider_payment_id: string | null;
  expires_at: string;
  paid_at: string | null;
  created_at: string;
}

export interface PendingDriverDebtPayment {
  id: string;
  amount: string;
  checkout_url: string | null;
  expires_at: string;
  created_at: string;
}

export interface DriverWalletAdminData {
  driver_id: string;
  wallet: DriverWalletSummary;
  transactions: DriverWalletTransaction[];
  debt_events?: DriverDebtEventItem[];
  debt_payments?: DriverDebtPaymentItem[];
  pending_debt_payment?: PendingDriverDebtPayment | null;
}

export interface DriverWalletAdminResponse {
  data: DriverWalletAdminData;
}

export type DebtSettlementMethod = 'cash' | 'transfer';

export interface SettleDriverDebtPayload {
  amount: string;
  method: DebtSettlementMethod;
  notes: string;
}

export interface SettleDriverDebtResponse {
  data: DriverWalletSummary;
}
