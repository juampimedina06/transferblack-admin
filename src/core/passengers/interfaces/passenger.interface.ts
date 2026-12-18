export type PassengerAccountStatus = 'active' | 'blocked' | 'deleted';

export type PassengerLoyaltyTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'BLACK';

export type PassengerMetricsPeriod = 'all' | '7d' | '30d' | '90d';

export type PassengerSortBy =
  | 'createdAt'
  | 'completedTrips'
  | 'totalSpent'
  | 'lastTripAt'
  | 'cancellationRate';

export const PASSENGER_LOYALTY_TIERS: ReadonlyArray<{
  value: PassengerLoyaltyTier;
  label: string;
  minTrips90d: number;
}> = [
  { value: 'BLACK', label: 'Black', minTrips90d: 30 },
  { value: 'GOLD', label: 'Oro', minTrips90d: 15 },
  { value: 'SILVER', label: 'Plata', minTrips90d: 5 },
  { value: 'BRONZE', label: 'Bronce', minTrips90d: 0 },
];

export const PASSENGER_METRICS_PERIODS: ReadonlyArray<{
  value: PassengerMetricsPeriod;
  label: string;
}> = [
  { value: 'all', label: 'Histórico' },
  { value: '90d', label: 'Últimos 90 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: '7d', label: 'Últimos 7 días' },
];

export const PASSENGER_SORT_OPTIONS: ReadonlyArray<{
  value: PassengerSortBy;
  label: string;
}> = [
  { value: 'completedTrips', label: 'Más viajes' },
  { value: 'totalSpent', label: 'Mayor gasto' },
  { value: 'lastTripAt', label: 'Último viaje' },
  { value: 'cancellationRate', label: 'Mayor cancelación' },
  { value: 'createdAt', label: 'Fecha de registro' },
];

export interface PassengerListItem {
  id: string;
  fullName: string;
  email: string | null;
  phone?: string | null;
  status: PassengerAccountStatus;
  emailVerifiedAt?: string | null;
  lastLoginAt?: string | null;
  createdAt: string;
  completedTrips: number;
  cancelledTrips: number;
  totalSpent: number;
  avgTicket: number;
  cancellationRatePercent: number;
  lastTripAt: string | null;
  loyaltyTier: PassengerLoyaltyTier;
  isAtRisk: boolean;
  /** Contrato C3 (snake_case). Se acepta también camelCase por si el backend lo convierte. */
  gender_mismatch_report_count?: number;
  genderMismatchReportCount?: number;
}

export interface PassengersPaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PaginatedPassengersResponse {
  data: PassengerListItem[];
  pagination: PassengersPaginationMeta;
}

export interface GetPassengersFilters {
  page: number;
  limit: number;
  status?: PassengerAccountStatus;
  search?: string;
  order?: 'asc' | 'desc';
  sortBy?: PassengerSortBy;
  period?: PassengerMetricsPeriod;
  tier?: PassengerLoyaltyTier;
  minTrips?: number;
}

export interface TopPassengerItem {
  id: string;
  fullName: string;
  email: string | null;
  completedTrips: number;
  totalSpent: number;
  loyaltyTier: PassengerLoyaltyTier;
}

export interface PassengersKpisData {
  period: PassengerMetricsPeriod;
  totalPassengers: number;
  activeInPeriod: number;
  frequentPassengers: number;
  vipCount: number;
  atRiskCount: number;
  topPassengers: TopPassengerItem[];
}

export interface PassengersKpisResponse {
  data: PassengersKpisData;
}

export interface PassengerRecentTrip {
  id: string;
  status: string;
  originAddress?: string | null;
  destinationAddress?: string | null;
  totalAmount?: number | null;
  createdAt: string;
}

export interface PassengerLoyaltyInfo {
  tier: PassengerLoyaltyTier;
  tripsInWindow: number;
  nextTier: PassengerLoyaltyTier | null;
  tripsToNextTier: number;
  isAtRisk: boolean;
}

export interface PassengerDetail {
  id: string;
  email: string | null;
  status: PassengerAccountStatus;
  roles: string[];
  emailVerifiedAt?: string | null;
  lastLoginAt?: string | null;
  createdAt: string;
  profile: {
    firstName?: string | null;
    lastName?: string | null;
    fullName: string;
    phoneE164?: string | null;
    documentType?: string | null;
    documentNumber?: string | null;
    birthDate?: string | null;
    addressText?: string | null;
    avatarUrl?: string | null;
  };
  stats: {
    totalTrips: number;
    completedTrips: number;
    cancelledTrips: number;
    totalSpent?: number;
    avgTicket?: number;
    cancellationRatePercent?: number;
    tripsLast30Days?: number;
    tripsLast90Days?: number;
    lastTripAt?: string | null;
    vouchersIssuedCount?: number;
    vouchersRedeemedCount?: number;
  };
  loyalty?: PassengerLoyaltyInfo;
  recentTrips: PassengerRecentTrip[];
  gender_mismatch_report_count?: number;
  genderMismatchReportCount?: number;
  suspension?: PassengerSuspension | null;
  /** Viaje inmediato en curso (searching a in_progress); null si no hay. */
  active_trip?: PassengerActiveTrip | null;
  /** Deuda activa del pasajero en ledger (por cancelaciones en efectivo); texto decimal ARS. */
  pending_cancellation_debt?: string | null;
  pendingCancellationDebt?: string | null;
}

export interface PassengerActiveTrip {
  id: string;
  status: string;
}

export interface PassengerSuspension {
  suspended_at?: string | null;
  suspended_by?: string | null;
  reason?: string | null;
  suspendedAt?: string | null;
  suspendedBy?: string | null;
}

/** Suspensión normalizada, sin importar si el backend la manda en snake_case o camelCase. */
export const normalizePassengerSuspension = (
  suspension?: PassengerSuspension | null,
): { suspendedAt: string | null; suspendedBy: string | null; reason: string | null } | null => {
  if (!suspension) return null;
  return {
    suspendedAt: suspension.suspended_at ?? suspension.suspendedAt ?? null,
    suspendedBy: suspension.suspended_by ?? suspension.suspendedBy ?? null,
    reason: suspension.reason ?? null,
  };
};

export const getPassengerReportCount = (
  passenger: Pick<PassengerDetail, 'gender_mismatch_report_count' | 'genderMismatchReportCount'>,
): number => passenger.gender_mismatch_report_count ?? passenger.genderMismatchReportCount ?? 0;

export const getPassengerPendingCancellationDebt = (
  passenger: Pick<PassengerDetail, 'pending_cancellation_debt' | 'pendingCancellationDebt'>,
): number => {
  const raw = passenger.pending_cancellation_debt ?? passenger.pendingCancellationDebt;
  if (raw == null || raw === '') return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

/** `reason` es obligatorio al suspender (3 a 500 caracteres). */
export type PassengerStatusPayload =
  | { status: 'blocked'; reason: string }
  | { status: 'active' };

export interface PassengerStatusResult {
  passenger_id: string;
  status: PassengerAccountStatus;
  suspension: PassengerSuspension | null;
}

export interface PassengerDetailResponse {
  data: PassengerDetail;
}
