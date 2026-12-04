import React from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  Pause,
  Pencil,
  Play,
  Square,
} from 'lucide-react';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import {
  getPromotionComputedStatus,
  type MerchantOption,
  type PaginatedPromotionsResponse,
  type PromotionItem,
} from '../../../core/promotions/interfaces/promotion.interface';
import { summarizePromotionRules } from '../schemas/promotionForm.schema';
import { PromotionAudienceBadge } from './PromotionAudienceBadge';
import { PromotionStatusBadge } from './PromotionStatusBadge';

interface PromotionsTableProps {
  data: PaginatedPromotionsResponse | undefined;
  merchantsById: Map<string, MerchantOption>;
  isLoading: boolean;
  isError: boolean;
  currentPage: number;
  busyPromotionId: string | null;
  onPageChange: (page: number) => void;
  onEdit: (promo: PromotionItem) => void;
  onToggleActive: (promo: PromotionItem) => void;
  onFinalize: (promo: PromotionItem) => void;
}

const formatArs = (value: string | number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(Number(value));

export const PromotionsTable: React.FC<PromotionsTableProps> = ({
  data,
  merchantsById,
  isLoading,
  isError,
  currentPage,
  busyPromotionId,
  onPageChange,
  onEdit,
  onToggleActive,
  onFinalize,
}) => {
  if (isError) {
    return (
      <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-xl border border-red-200 dark:border-red-900/40 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">
          Ocurrió un error al cargar las promociones.
        </p>
        <p className="text-sm text-red-500 dark:text-red-400/80 mt-1">
          Intentá nuevamente en unos segundos.
        </p>
      </div>
    );
  }

  const rows = data?.data ?? [];

  return (
    <div className="bg-white dark:bg-dark-surface rounded-xl shadow-sm border border-gray-200/80 dark:border-dark-border flex flex-col w-full overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/60 dark:bg-dark-card">
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Promoción / Comercio
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Descuento
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap hidden md:table-cell">
                Vigencia y stock
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Estado
              </th>
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-48" /></td>
                  <td className="py-4 px-3.5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20" /></td>
                  <td className="py-4 px-3.5 hidden md:table-cell"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-32" /></td>
                  <td className="py-4 px-3.5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-16" /></td>
                  <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20 ml-auto" /></td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-11 h-11 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      No hay promociones para mostrar
                    </p>
                    <p className="text-sm mt-0.5">
                      Creá una nueva promoción o ajustá los filtros de búsqueda.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((promo) => {
                const merchant = merchantsById.get(promo.merchantId);
                const status = getPromotionComputedStatus(promo);
                const rules = summarizePromotionRules(promo.rulesJson);
                const isBusy = busyPromotionId === promo.id;
                const isEnded = status === 'ended';

                return (
                  <tr
                    key={promo.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <p className="text-[13px] font-semibold text-gray-900 dark:text-white leading-snug">
                        {promo.title}
                      </p>
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5 text-[11.5px] text-gray-500 dark:text-gray-400">
                        <span>{merchant?.name || 'Comercio asociado'}</span>
                        <span className="text-gray-300 dark:text-gray-600">·</span>
                        <PromotionAudienceBadge audience={promo.targetAudience} />
                      </div>
                      {rules.length > 0 && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                          Reglas: {rules.slice(0, 2).join(' · ')}
                          {rules.length > 2 ? ` (+${rules.length - 2})` : ''}
                        </p>
                      )}
                    </td>

                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <span className="text-[13px] font-bold text-gray-900 dark:text-champagne-gold block tabular-nums">
                        {promo.discountType === 'PERCENTAGE'
                          ? `${Number(promo.discountValue)}% OFF`
                          : `${formatArs(promo.discountValue)} OFF`}
                      </span>
                      {promo.discountType === 'PERCENTAGE' && promo.maxDiscountAmount && (
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                          Tope {formatArs(promo.maxDiscountAmount)}
                        </span>
                      )}
                    </td>

                    <td className="px-3.5 py-3.5 whitespace-nowrap text-[12px] text-gray-600 dark:text-gray-300 hidden md:table-cell">
                      <div className="tabular-nums">
                        {format(new Date(promo.validFrom), 'dd/MM/yy', { locale: es })} →{' '}
                        <strong className="text-gray-900 dark:text-white">
                          {format(new Date(promo.validUntil), 'dd/MM/yy', { locale: es })}
                        </strong>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 tabular-nums">
                        <strong className="text-gray-700 dark:text-gray-200">
                          {promo.issuedCount}
                        </strong>
                        {promo.maxTotalEmissions !== null
                          ? ` / ${promo.maxTotalEmissions} emitidos`
                          : ' emitidos'}
                        {promo.maxPerUser !== null ? ` · máx. ${promo.maxPerUser}/usu.` : ''}
                      </div>
                    </td>

                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <PromotionStatusBadge status={status} />
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onEdit(promo)}
                          title="Editar promoción"
                          aria-label={`Editar ${promo.title}`}
                          className="p-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        {!isEnded && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onToggleActive(promo)}
                            title={promo.isActive ? 'Pausar promoción' : 'Reactivar promoción'}
                            aria-label={
                              promo.isActive
                                ? `Pausar ${promo.title}`
                                : `Reactivar ${promo.title}`
                            }
                            className={`p-1.5 rounded-lg transition-colors disabled:opacity-40 cursor-pointer ${
                              promo.isActive
                                ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10'
                                : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                            }`}
                          >
                            {promo.isActive ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </button>
                        )}

                        {!isEnded && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onFinalize(promo)}
                            title="Finalizar promoción"
                            aria-label={`Finalizar ${promo.title}`}
                            className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            <Square className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {data?.pagination && data.pagination.totalPages > 0 && (
        <div className="px-4 py-3.5 border-t border-gray-100 dark:border-dark-border flex items-center justify-between bg-white dark:bg-dark-surface">
          <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Página{' '}
            <span className="font-semibold text-gray-900 dark:text-white">{currentPage}</span> de{' '}
            <span className="font-semibold text-gray-900 dark:text-white">
              {data.pagination.totalPages}
            </span>
            <span className="mx-2 text-gray-300 dark:text-gray-600">•</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              <AnimatedNumber value={data.pagination.totalCount} />
            </span>{' '}
            {data.pagination.totalCount === 1 ? 'promoción' : 'promociones'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || isLoading}
              aria-label="Página anterior"
              className="p-2 border border-gray-200 dark:border-dark-border rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= data.pagination.totalPages || isLoading}
              aria-label="Página siguiente"
              className="p-2 border border-gray-200 dark:border-dark-border rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
