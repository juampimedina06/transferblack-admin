import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import clsx from 'clsx';
import {
  getEffectiveVoucherStatus,
  type VoucherAuditItem,
  type VoucherAuditPagination,
} from '../../../core/vouchers/interfaces/voucher-analytics.interface';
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
      // Clipboard API may be unavailable in insecure contexts; ignore silently.
    }
  };

  if (isLoading && items.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 space-y-3 animate-pulse">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        ))}
      </div>
    );
  }

  if (isError && items.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/70 dark:bg-rose-950/20 p-8 text-center">
        <AlertTriangle className="w-8 h-8 text-rose-600 dark:text-rose-400 mx-auto mb-3" />
        <h3 className="text-sm font-semibold text-rose-800 dark:text-rose-200">
          Error al cargar la auditoría de vouchers
        </h3>
        <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-1 max-w-md mx-auto">
          {errorMessage || 'Ocurrió un problema al consultar los cupones.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
          <Ticket className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          No se encontraron vouchers
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
          No hay registros que coincidan con el rango de fechas, estado, comercio o código buscado.
        </p>
      </div>
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const totalCount = pagination?.totalCount ?? items.length;

  return (
    <div
      className={clsx(
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm overflow-hidden transition-opacity duration-200',
        isRefreshing && 'opacity-75',
      )}
    >
      <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Auditoría de vouchers
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {totalCount.toLocaleString('es-AR')} registros encontrados
          </p>
        </div>
        {isRefreshing && (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            Actualizando...
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-3 px-5">Código</th>
              <th className="py-3 px-4">Estado</th>
              <th className="py-3 px-4">Comercio / Promoción</th>
              <th className="py-3 px-4">Pasajero</th>
              <th className="py-3 px-4">Emitido</th>
              <th className="py-3 px-4">Vencimiento</th>
              <th className="py-3 px-5">Canjeado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
            {items.map((item) => {
              const effectiveStatus = getEffectiveVoucherStatus(item);
              const isCopied = copiedId === item.id;

              return (
                <tr
                  key={item.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-xs font-semibold px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70">
                        {item.code}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(item.id, item.code)}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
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
                  </td>

                  <td className="py-3.5 px-4">
                    <VoucherStatusBadge status={effectiveStatus} />
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.merchant.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span>{item.promotion.title}</span>
                      <span className="inline-flex px-1.5 py-0.2 rounded bg-amber-50 dark:bg-champagne-gold/15 text-amber-700 dark:text-champagne-gold font-semibold text-[11px]">
                        {formatDiscount(
                          item.promotion.discountType,
                          item.promotion.discountValue,
                        )}
                      </span>
                    </p>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      {item.user?.email || 'Sin email registrado'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                    {formatDateTime(item.issuedAt)}
                  </td>

                  <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                    {formatDateTime(item.expiresAt)}
                  </td>

                  <td className="py-3.5 px-5 text-xs whitespace-nowrap tabular-nums">
                    {item.redeemedAt ? (
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        {formatDateTime(item.redeemedAt)}
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50/40 dark:bg-slate-950/30">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Página{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {currentPage}
            </span>{' '}
            de{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {totalPages}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || isRefreshing}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || isRefreshing}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Siguiente
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
