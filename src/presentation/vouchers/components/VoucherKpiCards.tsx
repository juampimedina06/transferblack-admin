import React from 'react';
import {
  Ticket,
  CheckCircle2,
  TrendingUp,
  Store,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import clsx from 'clsx';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import type { VoucherKpisData } from '../../../core/vouchers/interfaces/voucher-analytics.interface';

interface VoucherKpiCardsProps {
  data?: VoucherKpisData;
  totalCatalogActiveMerchants: number;
  isLoading: boolean;
  isRefreshing: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
}

export const VoucherKpiCards: React.FC<VoucherKpiCardsProps> = ({
  data,
  totalCatalogActiveMerchants,
  isLoading,
  isRefreshing,
  isError,
  errorMessage,
  onRetry,
}) => {
  if (isLoading && !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 animate-pulse"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-9 w-9 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-8 w-24 rounded bg-slate-200 dark:bg-slate-800 mb-2" />
            <div className="h-3 w-40 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
        ))}
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
              No pudimos cargar las métricas de vouchers
            </p>
            <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-0.5">
              {errorMessage || 'Verificá tu conexión e intentá nuevamente.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  const summary = data?.summary ?? {
    totalIssued: 0,
    totalRedeemed: 0,
    totalExpired: 0,
    totalCancelled: 0,
    totalActiveIssued: 0,
    conversionRatePercent: 0,
  };
  const redemptionLogs = data?.redemptionLogs ?? {
    totalAttempts: 0,
    successfulRedemptions: 0,
    rejectedAttempts: 0,
  };
  const activeMerchantsInPeriod = data?.byMerchant?.length ?? 0;

  return (
    <div
      className={clsx(
        'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 transition-opacity duration-200',
        isRefreshing && 'opacity-80',
      )}
    >
      {/* Emitidos */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cupones emitidos
          </span>
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <Ticket className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          <AnimatedNumber value={summary.totalIssued} />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-sky-600 dark:text-sky-400">
            {summary.totalActiveIssued}
          </span>{' '}
          vigentes ·{' '}
          <span className="font-medium text-amber-600 dark:text-amber-400">
            {summary.totalExpired}
          </span>{' '}
          vencidos
          {summary.totalCancelled > 0 && (
            <>
              {' '}
              ·{' '}
              <span className="font-medium text-rose-600 dark:text-rose-400">
                {summary.totalCancelled}
              </span>{' '}
              cancelados
            </>
          )}
        </p>
      </div>

      {/* Canjeados */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cupones canjeados
          </span>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          <AnimatedNumber value={summary.totalRedeemed} />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {redemptionLogs.totalAttempts > 0 ? (
            <>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {redemptionLogs.successfulRedemptions}
              </span>{' '}
              exitosos ·{' '}
              <span className="font-medium text-rose-600 dark:text-rose-400">
                {redemptionLogs.rejectedAttempts}
              </span>{' '}
              rechazados
            </>
          ) : (
            'Sin intentos de canje registrados'
          )}
        </p>
      </div>

      {/* Tasa de conversión */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tasa de conversión
          </span>
          <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-champagne-gold/15 text-amber-600 dark:text-champagne-gold flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          <AnimatedNumber
            value={summary.conversionRatePercent}
            decimals={1}
            suffix="%"
          />
        </div>
        <div className="mt-2.5 space-y-1">
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 dark:from-champagne-gold dark:to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, summary.conversionRatePercent))}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Canjeados sobre total emitidos
          </p>
        </div>
      </div>

      {/* Comercios activos */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Comercios activos
          </span>
          <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <Store className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          <AnimatedNumber value={activeMerchantsInPeriod} />
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Con actividad en el filtro ·{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {totalCatalogActiveMerchants}
          </span>{' '}
          habilitados
        </p>
      </div>
    </div>
  );
};
