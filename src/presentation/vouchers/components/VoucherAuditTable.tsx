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
} from '../../../core/vouchers/interfaces/voucher-analytics.interface';
import { PromotionAudienceBadge } from '../../promotions/components/PromotionAudienceBadge';
import { VoucherStatusBadge } from './VoucherStatusBadge';

interface VoucherAuditTableProps {
  items: VoucherAuditItem[];
  pagination?: VoucherAuditPagination;
  isLoading: boolean;
  isRefreshing: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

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
      <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-xl border border-red-200 dark:border-red-900/40 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">
          Ocurrió un error al cargar la auditoría de vouchers.
        </p>
        <p className="text-sm text-red-500 dark:text-red-400/80 mt-1">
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
      </div>
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalCount = pagination?.totalCount ?? items.length;

  return (
    <div
      className={clsx(
        'bg-white dark:bg-dark-surface rounded-xl shadow-sm border border-gray-200/80 dark:border-dark-border flex flex-col w-full overflow-hidden transition-all duration-200',
        isRefreshing && 'opacity-80',
      )}
    >
      <div className="px-4 py-3.5 border-b border-gray-100 dark:border-dark-border flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            Auditoría de vouchers
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {totalCount.toLocaleString('es-AR')} registros encontrados
          </p>
        </div>
        {isRefreshing && (
          <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-champagne-gold" />
            Actualizando...
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/60 dark:bg-dark-card">
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Cupón / Usuario
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Comercio / Promoción
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Estado
              </th>
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap hidden md:table-cell">
                Fechas
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-sm">
            {isLoading && items.length === 0 ? (
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="animate-pulse">
                  <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-32" /></td>
                  <td className="py-4 px-3.5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-44" /></td>
                  <td className="py-4 px-3.5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-16" /></td>
                  <td className="py-4 px-4 hidden md:table-cell"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-32" /></td>
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-11 h-11 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      No se encontraron vouchers
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm">
                      No hay registros que coincidan con el rango de fechas, estado, comercio o código buscado.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const effectiveStatus = getEffectiveVoucherStatus(item);
                const isCopied = copiedId === item.id;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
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
                      </div>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate max-w-[200px] mt-0.5">
                        {item.user?.email || 'Sin email registrado'}
                      </p>
                    </td>

                    <td className="py-3.5 px-3.5">
                      <p className="font-semibold text-gray-900 dark:text-white leading-snug text-[13px]">
                        {item.merchant.name}
                      </p>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-x-2 gap-y-0.5 flex-wrap">
                        <span>{item.promotion.title}</span>
                        <span className="font-semibold text-amber-700 dark:text-champagne-gold text-[11px] tabular-nums">
                          {formatDiscount(
                            item.promotion.discountType,
                            item.promotion.discountValue,
                          )}
                        </span>
                        {item.promotion.targetAudience && (
                          <PromotionAudienceBadge audience={item.promotion.targetAudience} />
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <VoucherStatusBadge status={effectiveStatus} />
                    </td>

                    <td className="py-3.5 px-4 text-[11.5px] text-gray-600 dark:text-gray-300 whitespace-nowrap tabular-nums hidden md:table-cell">
                      <div>
                        <span className="text-gray-400">Emitido:</span>{' '}
                        {formatDateTime(item.issuedAt)}
                      </div>
                      <div>
                        <span className="text-gray-400">Vence:</span>{' '}
                        {formatDateTime(item.expiresAt)}
                      </div>
                      {item.redeemedAt && (
                        <div className="text-emerald-600 dark:text-emerald-400 font-medium">
                          Canjeado: {formatDateTime(item.redeemedAt)}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-4 py-3.5 border-t border-gray-100 dark:border-dark-border flex items-center justify-between gap-4 bg-gray-50/40 dark:bg-dark-card/60">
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
    </div>
  );
};
