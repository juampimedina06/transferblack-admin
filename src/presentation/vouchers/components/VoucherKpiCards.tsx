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
import { Button, Card } from '../../components/common';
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
          <Card key={index} className="animate-pulse">
            <div className="flex items-center justify-between mb-3">
              <div className="h-3.5 w-28 rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-white/10" />
            </div>
            <div className="h-7 w-20 rounded bg-gray-200 dark:bg-white/10 mb-2" />
            <div className="h-3 w-36 rounded bg-gray-100 dark:bg-white/5" />
          </Card>
        ))}
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">
              No pudimos cargar las métricas de vouchers
            </p>
            <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-0.5">
              {errorMessage || 'Verificá tu conexión e intentá nuevamente.'}
            </p>
          </div>
        </div>
        <Button
          variant="danger"
          size="sm"
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={onRetry}
        >
          Reintentar
        </Button>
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
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Cupones emitidos
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
              <AnimatedNumber value={summary.totalIssued} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center shrink-0">
            <Ticket className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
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
              <span className="font-medium text-red-600 dark:text-red-400">
                {summary.totalCancelled}
              </span>{' '}
              cancelados
            </>
          )}
        </p>
      </Card>

      {/* Canjeados */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Cupones canjeados
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              <AnimatedNumber value={summary.totalRedeemed} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          {redemptionLogs.totalAttempts > 0 ? (
            <>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {redemptionLogs.successfulRedemptions}
              </span>{' '}
              exitosos ·{' '}
              <span className="font-medium text-red-600 dark:text-red-400">
                {redemptionLogs.rejectedAttempts}
              </span>{' '}
              rechazados
            </>
          ) : (
            'Sin intentos de canje registrados'
          )}
        </p>
      </Card>

      {/* Tasa de conversión */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Tasa de conversión
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-champagne-gold mt-1 tabular-nums">
              <AnimatedNumber
                value={summary.conversionRatePercent}
                decimals={1}
                suffix="%"
              />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-champagne-gold/15 text-amber-600 dark:text-champagne-gold flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 space-y-1">
          <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-champagne-gold transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, summary.conversionRatePercent))}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            Canjeados sobre total emitidos
          </p>
        </div>
      </Card>

      {/* Comercios activos */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Comercios activos
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
              <AnimatedNumber value={activeMerchantsInPeriod} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-platinum flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Con actividad en el filtro ·{' '}
          <span className="font-semibold text-gray-700 dark:text-gray-200">
            {totalCatalogActiveMerchants}
          </span>{' '}
          habilitados
        </p>
      </Card>
    </div>
  );
};
