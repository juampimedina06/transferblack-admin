import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  RefreshCw,
} from 'lucide-react';
import clsx from 'clsx';
import { Button } from '../../components/common';
import {
  getEffectiveVoucherStatus,
  type VoucherAuditItem,
  type VoucherAuditPagination,
  type VoucherStatus,
} from '../../../core/vouchers/interfaces/voucher-analytics.interface';
import { VoucherStatusBadge } from './VoucherStatusBadge';

interface VoucherAuditTableProps {
  items: VoucherAuditItem[];
  pagination?: VoucherAuditPagination;
  selectedStatus: '' | VoucherStatus;
  onStatusChange: (status: '' | VoucherStatus) => void;
  isLoading: boolean;
  isRefreshing: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

const QUICK_STATUS_FILTERS: Array<{ value: '' | VoucherStatus; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'REDEEMED', label: 'Canjeados' },
  { value: 'ISSUED', label: 'Vigentes' },
  { value: 'EXPIRED', label: 'Vencidos' },
];

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatDiscount(discountType: string, discountValue: string): string {
  const numeric = Number(discountValue);
  if (!Number.isFinite(numeric)) return discountValue;
  if (discountType === 'PERCENTAGE') {
    return `${numeric}% OFF`;
  }
  return `$${numeric.toLocaleString('es-AR')} OFF`;
}

export const VoucherAuditTable: React.FC<VoucherAuditTableProps> = ({
  items,
  pagination,
  selectedStatus,
  onStatusChange,
  isLoading,
  isRefreshing,
  isError,
  errorMessage,
  onRetry,
  onPageChange,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API may be unavailable in insecure contexts.
    }
  };

  if (isError && items.length === 0) {
    return (
      <section className="bg-red-50 dark:bg-red-950/20 p-6 rounded-2xl border border-red-200 dark:border-red-900/40 text-center flex flex-col items-center justify-center">
        <p className="text-red-600 dark:text-red-400 font-semibold text-sm">
          No pudimos cargar la auditoría de canjes
        </p>
        <p className="text-xs text-red-500 dark:text-red-400/80 mt-1">
          {errorMessage || 'Intentá nuevamente en unos segundos.'}
        </p>
        <div className="mt-4">
          <Button
            variant="danger"
            size="sm"
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={onRetry}
          >
            Reintentar
          </Button>
        </div>
      </section>
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalCount = pagination?.totalCount ?? items.length;

  return (
    <section
      className={clsx(
        'bg-white dark:bg-dark-surface rounded-2xl shadow-sm border border-gray-200/80 dark:border-dark-border flex flex-col w-full overflow-hidden transition-opacity duration-200',
        isRefreshing && 'opacity-75',
      )}
    >
      <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white">
              Auditoría de canjes
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {totalCount.toLocaleString('es-AR')}{' '}
              {totalCount === 1 ? 'cupón registrado' : 'cupones registrados'}
            </p>
          </div>
          {isRefreshing && (
            <RefreshCw
              className="w-3.5 h-3.5 animate-spin text-champagne-gold shrink-0"
              aria-label="Actualizando"
            />
          )}
        </div>

        <div className="inline-flex items-center p-0.5 rounded-full bg-gray-100 dark:bg-dark-card border border-gray-200/80 dark:border-dark-border self-start sm:self-auto overflow-x-auto max-w-full">
          {QUICK_STATUS_FILTERS.map((opt) => (
            <button
              key={opt.value || 'all'}
              type="button"
              onClick={() => onStatusChange(opt.value)}
              className={clsx(
                'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                selectedStatus === opt.value
                  ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-champagne-gold font-semibold shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-white/[0.02]">
              <th className="px-5 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Fecha
              </th>
              <th className="px-3.5 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Voucher
              </th>
              <th className="px-5 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">
                Estado
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-sm">
            {isLoading && items.length === 0 ? (
              Array.from({ length: 4 }).map((_, index) => (
                <tr key={index} className="animate-pulse">
                  <td className="py-4 px-5">
                    <div className="h-3.5 bg-gray-200 dark:bg-white/10 rounded w-24" />
                  </td>
                  <td className="py-4 px-3.5">
                    <div className="h-3.5 bg-gray-200 dark:bg-white/10 rounded w-40 mb-1.5" />
                    <div className="h-3 bg-gray-100 dark:bg-white/5 rounded w-32" />
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="h-3.5 bg-gray-200 dark:bg-white/10 rounded w-16 ml-auto" />
                  </td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-12 px-6 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-8 h-8 mb-2.5 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      No hay cupones para este filtro
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xs">
                      Probá cambiar el estado, ampliar las fechas o limpiar la búsqueda.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const effectiveStatus = getEffectiveVoucherStatus(item);
                const isCopied = copiedId === item.id;
                const primaryDate = item.redeemedAt ?? item.issuedAt;
                const primaryDateLabel = item.redeemedAt ? 'Canjeado' : 'Emitido';

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap align-top tabular-nums">
                      <p className="text-xs font-medium text-gray-900 dark:text-gray-100">
                        {formatDateTime(primaryDate)}
                      </p>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                        {primaryDateLabel}
                      </p>
                    </td>

                    <td className="py-3.5 px-3.5 align-top">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <code className="font-mono text-xs font-semibold text-gray-900 dark:text-white">
                          {item.code}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(item.id, item.code)}
                          className="p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                          title="Copiar código"
                          aria-label={`Copiar código ${item.code}`}
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-champagne-gold tabular-nums">
                          {formatDiscount(
                            item.promotion.discountType,
                            item.promotion.discountValue,
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 leading-snug">
                        <span className="font-medium text-gray-800 dark:text-gray-200">
                          {item.merchant.name}
                        </span>
                        <span className="text-gray-400 dark:text-gray-500"> · </span>
                        <span className="text-gray-500 dark:text-gray-400">
                          {item.promotion.title}
                        </span>
                      </p>
                      {item.user?.email && (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 truncate max-w-[260px] mt-0.5">
                          {item.user.email}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-5 text-right whitespace-nowrap align-top">
                      <VoucherStatusBadge status={effectiveStatus} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-gray-100 dark:border-dark-border flex items-center justify-between gap-4 bg-gray-50/40 dark:bg-white/[0.02]">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Página{' '}
            <span className="font-semibold text-gray-900 dark:text-white">
              {currentPage}
            </span>{' '}
            de{' '}
            <span className="font-semibold text-gray-900 dark:text-white">
              {totalPages}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
              disabled={currentPage <= 1 || isRefreshing}
              onClick={() => onPageChange(currentPage - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="secondary"
              size="sm"
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              disabled={currentPage >= totalPages || isRefreshing}
              onClick={() => onPageChange(currentPage + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </section>
  );
};
