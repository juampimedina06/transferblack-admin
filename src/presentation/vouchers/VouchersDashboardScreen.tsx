import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Filter,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Ticket,
} from 'lucide-react';
import clsx from 'clsx';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import type { VoucherStatus } from '../../core/vouchers/interfaces/voucher-analytics.interface';
import { useMerchantsSelector } from '../promotions/hooks/usePromotions';
import {
  useExportVoucherAuditCsv,
  usePromotionsSelector,
  useVoucherAudit,
  useVoucherKpis,
} from './hooks/useVoucherAnalytics';
import { VoucherKpiCards } from './components/VoucherKpiCards';
import { VoucherBreakdownSection } from './components/VoucherBreakdownSection';
import { VoucherAuditTable } from './components/VoucherAuditTable';

type DatePreset = 'all' | '7d' | '30d' | 'month' | 'custom';

function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateInputToIsoBoundary(value: string, boundary: 'start' | 'end'): string | undefined {
  if (!value) return undefined;
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return undefined;
  const [year, month, day] = parts;
  const date =
    boundary === 'start'
      ? new Date(year, month - 1, day, 0, 0, 0, 0)
      : new Date(year, month - 1, day, 23, 59, 59, 999);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

const STATUS_OPTIONS: Array<{ value: '' | VoucherStatus; label: string }> = [
  { value: '', label: 'Todos los estados' },
  { value: 'ISSUED', label: 'Vigentes' },
  { value: 'REDEEMED', label: 'Canjeados' },
  { value: 'EXPIRED', label: 'Vencidos' },
  { value: 'CANCELLED', label: 'Cancelados' },
];

export const VouchersDashboardScreen: React.FC = () => {
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [promotionId, setPromotionId] = useState('');
  const [status, setStatus] = useState<'' | VoucherStatus>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const next = searchInput.trim();
    if (next === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setDebouncedSearch(next);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    if (!exportFeedback) return;
    const timer = window.setTimeout(() => setExportFeedback(null), 6000);
    return () => window.clearTimeout(timer);
  }, [exportFeedback]);

  const hasInvalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);

  const fromIso = useMemo(() => dateInputToIsoBoundary(fromDate, 'start'), [fromDate]);
  const toIso = useMemo(() => dateInputToIsoBoundary(toDate, 'end'), [toDate]);

  const kpisFilters = useMemo(
    () => ({
      from: fromIso,
      to: toIso,
      merchantId: merchantId || undefined,
      promotionId: promotionId || undefined,
    }),
    [fromIso, toIso, merchantId, promotionId],
  );

  const auditFilters = useMemo(
    () => ({
      ...kpisFilters,
      page,
      limit: 20,
      status: status || undefined,
      search: debouncedSearch || undefined,
    }),
    [kpisFilters, page, status, debouncedSearch],
  );

  const { data: merchantsData } = useMerchantsSelector();
  const merchants = merchantsData?.data ?? [];
  const totalCatalogActiveMerchants = useMemo(
    () => merchants.filter((m) => m.isActive).length,
    [merchants],
  );

  const { data: promotionsData } = usePromotionsSelector(merchantId || undefined);
  const promotions = promotionsData?.data ?? [];

  const kpisQuery = useVoucherKpis(kpisFilters, !hasInvalidDateRange);
  const auditQuery = useVoucherAudit(auditFilters, !hasInvalidDateRange);
  const exportMutation = useExportVoucherAuditCsv();

  const applyDatePreset = (preset: Exclude<DatePreset, 'custom'>) => {
    setDatePreset(preset);
    setPage(1);
    const today = new Date();

    if (preset === 'all') {
      setFromDate('');
      setToDate('');
      return;
    }

    if (preset === '7d') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      setFromDate(toLocalDateInputValue(start));
      setToDate(toLocalDateInputValue(today));
      return;
    }

    if (preset === '30d') {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      setFromDate(toLocalDateInputValue(start));
      setToDate(toLocalDateInputValue(today));
      return;
    }

    if (preset === 'month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      setFromDate(toLocalDateInputValue(start));
      setToDate(toLocalDateInputValue(today));
    }
  };

  const handleMerchantChange = (nextMerchantId: string) => {
    setMerchantId(nextMerchantId);
    setPromotionId('');
    setPage(1);
  };

  const handlePromotionChange = (nextPromotionId: string, relatedMerchantId?: string) => {
    if (relatedMerchantId && nextPromotionId) {
      setMerchantId(relatedMerchantId);
    }
    setPromotionId(nextPromotionId);
    setPage(1);
  };

  const handleResetFilters = () => {
    setDatePreset('all');
    setFromDate('');
    setToDate('');
    setMerchantId('');
    setPromotionId('');
    setStatus('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    fromDate || toDate || merchantId || promotionId || status || debouncedSearch,
  );

  const handleRefreshAll = () => {
    void kpisQuery.refetch();
    void auditQuery.refetch();
  };

  const handleExportCsv = async () => {
    if (hasInvalidDateRange) return;
    setExportFeedback(null);
    try {
      const result = await exportMutation.mutateAsync({
        from: fromIso,
        to: toIso,
        merchantId: merchantId || undefined,
        promotionId: promotionId || undefined,
        status: status || undefined,
        search: debouncedSearch || undefined,
      });

      if (result.truncated) {
        setExportFeedback({
          type: 'warning',
          message: `Se descargó ${result.filename} con los primeros 10.000 registros. Acotá el rango de fechas para exportar el total.`,
        });
      } else {
        setExportFeedback({
          type: 'success',
          message: `Archivo ${result.filename} descargado correctamente.`,
        });
      }
    } catch (error) {
      setExportFeedback({
        type: 'error',
        message: extractApiErrorMessage(error, 'No se pudo exportar el archivo CSV.'),
      });
    }
  };

  const isAnyFetching = kpisQuery.isFetching || auditQuery.isFetching;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/5 dark:from-champagne-gold/25 dark:to-champagne-gold/5 border border-amber-500/25 dark:border-champagne-gold/30 flex items-center justify-center text-amber-600 dark:text-champagne-gold flex-shrink-0">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Vouchers y métricas
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                En tiempo real
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Seguimiento de cupones emitidos, canjes, tasa de conversión y auditoría exportable.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isAnyFetching || hasInvalidDateRange}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={clsx('w-4 h-4', isAnyFetching && 'animate-spin')} />
            Actualizar
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exportMutation.isPending || hasInvalidDateRange}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-champagne-gold dark:hover:bg-champagne-gold/90 text-white dark:text-obsidian shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {exportMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {exportMutation.isPending ? 'Exportando...' : 'Exportar CSV'}
          </button>
        </div>
      </div>

      {/* Export feedback banner */}
      {exportFeedback && (
        <div
          role="status"
          className={clsx(
            'rounded-xl border px-4 py-3 text-sm flex items-center gap-2.5',
            exportFeedback.type === 'success' &&
              'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200',
            exportFeedback.type === 'warning' &&
              'border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200',
            exportFeedback.type === 'error' &&
              'border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200',
          )}
        >
          {exportFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{exportFeedback.message}</span>
        </div>
      )}

      {/* Filter bar */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            Filtros de análisis
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'Todo' },
                { id: '7d', label: 'Últimos 7 días' },
                { id: '30d', label: 'Últimos 30 días' },
                { id: 'month', label: 'Este mes' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyDatePreset(preset.id)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border',
                  datePreset === preset.id
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-champagne-gold dark:text-obsidian dark:border-champagne-gold'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
              >
                {preset.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpiar
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Desde */}
          <div>
            <label
              htmlFor="voucher-filter-from"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
            >
              Desde
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="voucher-filter-from"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setDatePreset('custom');
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:focus:ring-champagne-gold/40"
              />
            </div>
          </div>

          {/* Hasta */}
          <div>
            <label
              htmlFor="voucher-filter-to"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
            >
              Hasta
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="voucher-filter-to"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setDatePreset('custom');
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:focus:ring-champagne-gold/40"
              />
            </div>
          </div>

          {/* Comercio */}
          <div>
            <label
              htmlFor="voucher-filter-merchant"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
            >
              Comercio
            </label>
            <select
              id="voucher-filter-merchant"
              value={merchantId}
              onChange={(e) => handleMerchantChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:focus:ring-champagne-gold/40"
            >
              <option value="">Todos los comercios</option>
              {merchants.map((merchant) => (
                <option key={merchant.id} value={merchant.id}>
                  {merchant.name}
                  {!merchant.isActive ? ' (inactivo)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Promoción */}
          <div>
            <label
              htmlFor="voucher-filter-promotion"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
            >
              Promoción
            </label>
            <select
              id="voucher-filter-promotion"
              value={promotionId}
              onChange={(e) => handlePromotionChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:focus:ring-champagne-gold/40"
            >
              <option value="">Todas las promociones</option>
              {promotions.map((promo) => (
                <option key={promo.id} value={promo.id}>
                  {promo.title}
                </option>
              ))}
            </select>
          </div>

          {/* Estado */}
          <div>
            <label
              htmlFor="voucher-filter-status"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
            >
              Estado (auditoría)
            </label>
            <select
              id="voucher-filter-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as '' | VoucherStatus);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:focus:ring-champagne-gold/40"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Búsqueda por código */}
          <div>
            <label
              htmlFor="voucher-filter-search"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1"
            >
              Código
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="voucher-filter-search"
                type="text"
                maxLength={64}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar código..."
                className="w-full pl-8 pr-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:focus:ring-champagne-gold/40"
              />
            </div>
          </div>
        </div>

        {hasInvalidDateRange && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            La fecha &quot;Hasta&quot; debe ser igual o posterior a &quot;Desde&quot;. Corregí el rango para actualizar las métricas.
          </div>
        )}
      </section>

      {/* KPI Cards */}
      <VoucherKpiCards
        data={kpisQuery.data?.data}
        totalCatalogActiveMerchants={totalCatalogActiveMerchants}
        isLoading={kpisQuery.isLoading}
        isRefreshing={kpisQuery.isFetching && kpisQuery.isPlaceholderData}
        isError={kpisQuery.isError}
        errorMessage={
          kpisQuery.error
            ? extractApiErrorMessage(kpisQuery.error, 'Error al cargar KPIs de vouchers.')
            : undefined
        }
        onRetry={() => void kpisQuery.refetch()}
      />

      {/* Breakdown by Merchant & Promotion */}
      <VoucherBreakdownSection
        byMerchant={kpisQuery.data?.data?.byMerchant ?? []}
        byPromotion={kpisQuery.data?.data?.byPromotion ?? []}
        selectedMerchantId={merchantId}
        selectedPromotionId={promotionId}
        isLoading={kpisQuery.isLoading}
        isRefreshing={kpisQuery.isFetching && kpisQuery.isPlaceholderData}
        onSelectMerchant={handleMerchantChange}
        onSelectPromotion={handlePromotionChange}
      />

      {/* Audit Table */}
      <VoucherAuditTable
        items={auditQuery.data?.data ?? []}
        pagination={auditQuery.data?.pagination}
        isLoading={auditQuery.isLoading}
        isRefreshing={auditQuery.isFetching && auditQuery.isPlaceholderData}
        isError={auditQuery.isError}
        errorMessage={
          auditQuery.error
            ? extractApiErrorMessage(auditQuery.error, 'Error al cargar la auditoría de vouchers.')
            : undefined
        }
        onRetry={() => void auditQuery.refetch()}
        onPageChange={setPage}
      />
    </div>
  );
};

export default VouchersDashboardScreen;
