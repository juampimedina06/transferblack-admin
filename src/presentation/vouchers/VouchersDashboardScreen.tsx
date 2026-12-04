import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import clsx from 'clsx';
import { Button, Card } from '../components/common';
import { AllianceSectionNav } from '../components/common/AllianceSectionNav';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import type { PromotionTargetAudience } from '../../core/promotions/interfaces/promotion.interface';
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

const AUDIENCE_OPTIONS: Array<{ value: '' | PromotionTargetAudience; label: string }> = [
  { value: '', label: 'Todas las audiencias' },
  { value: 'PASSENGER', label: 'Solo Pasajeros' },
  { value: 'DRIVER', label: 'Solo Choferes' },
  { value: 'BOTH', label: 'Ambos' },
];

export const VouchersDashboardScreen: React.FC = () => {
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [merchantId, setMerchantId] = useState('');
  const [promotionId, setPromotionId] = useState('');
  const [targetAudience, setTargetAudience] = useState<'' | PromotionTargetAudience>('');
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
      targetAudience: targetAudience || undefined,
    }),
    [fromIso, toIso, merchantId, promotionId, targetAudience],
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

  const { data: promotionsData } = usePromotionsSelector(
    merchantId || undefined,
    targetAudience || undefined,
  );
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
    setTargetAudience('');
    setStatus('');
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    fromDate || toDate || merchantId || promotionId || targetAudience || status || debouncedSearch,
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
        targetAudience: targetAudience || undefined,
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
    <div className="flex flex-col gap-6 w-full px-4 py-6">
      <AllianceSectionNav />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            Vouchers y Métricas
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            En tiempo real
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<RefreshCw className={clsx('w-4 h-4', isAnyFetching && 'animate-spin')} />}
            disabled={isAnyFetching || hasInvalidDateRange}
            onClick={handleRefreshAll}
          >
            Actualizar
          </Button>

          <Button
            variant="primary"
            size="md"
            isLoading={exportMutation.isPending}
            leftIcon={<Download className="w-4 h-4" />}
            disabled={hasInvalidDateRange}
            onClick={handleExportCsv}
          >
            {exportMutation.isPending ? 'Exportando...' : 'Exportar CSV'}
          </Button>
        </div>
      </div>

      {/* Export feedback banner */}
      {exportFeedback && (
        <div
          role="status"
          className={clsx(
            'px-4 py-3 rounded-xl text-xs font-medium border flex items-center gap-2.5',
            exportFeedback.type === 'success' &&
              'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300',
            exportFeedback.type === 'warning' &&
              'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300',
            exportFeedback.type === 'error' &&
              'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300',
          )}
        >
          {exportFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{exportFeedback.message}</span>
        </div>
      )}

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

      {/* Filter bar */}
      <Card className="!p-4 sm:!p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0">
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
                  'px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                  datePreset === preset.id
                    ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                    : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5',
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {/* Desde */}
          <div>
            <label
              htmlFor="voucher-filter-from"
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Desde
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="voucher-filter-from"
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setDatePreset('custom');
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white focus:outline-none focus:border-champagne-gold"
              />
            </div>
          </div>

          {/* Hasta */}
          <div>
            <label
              htmlFor="voucher-filter-to"
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Hasta
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="voucher-filter-to"
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setDatePreset('custom');
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white focus:outline-none focus:border-champagne-gold"
              />
            </div>
          </div>

          {/* Comercio */}
          <div>
            <label
              htmlFor="voucher-filter-merchant"
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Comercio
            </label>
            <select
              id="voucher-filter-merchant"
              value={merchantId}
              onChange={(e) => handleMerchantChange(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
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
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Promoción
            </label>
            <select
              id="voucher-filter-promotion"
              value={promotionId}
              onChange={(e) => handlePromotionChange(e.target.value)}
              className="w-full px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
            >
              <option value="">Todas las promociones</option>
              {promotions.map((promo) => (
                <option key={promo.id} value={promo.id}>
                  {promo.title}
                </option>
              ))}
            </select>
          </div>

          {/* Audiencia */}
          <div>
            <label
              htmlFor="voucher-filter-audience"
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Audiencia
            </label>
            <select
              id="voucher-filter-audience"
              value={targetAudience}
              onChange={(e) => {
                setTargetAudience(e.target.value as '' | PromotionTargetAudience);
                setPromotionId('');
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
            >
              {AUDIENCE_OPTIONS.map((opt) => (
                <option key={opt.value || 'all'} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Estado */}
          <div>
            <label
              htmlFor="voucher-filter-status"
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Estado
            </label>
            <select
              id="voucher-filter-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as '' | VoucherStatus);
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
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
              className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1"
            >
              Código
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="voucher-filter-search"
                type="text"
                maxLength={64}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar código..."
                className="w-full pl-8 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-champagne-gold"
              />
            </div>
          </div>
        </div>

        {hasInvalidDateRange && (
          <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            La fecha &quot;Hasta&quot; debe ser igual o posterior a &quot;Desde&quot;. Corregí el rango para actualizar las métricas.
          </div>
        )}
      </Card>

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
