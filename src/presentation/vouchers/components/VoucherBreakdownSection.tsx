import React, { useState } from 'react';
import { Store, Tag, BarChart3 } from 'lucide-react';
import clsx from 'clsx';
import type {
  VoucherMerchantKpi,
  VoucherPromotionKpi,
} from '../../../core/vouchers/interfaces/voucher-analytics.interface';

interface VoucherBreakdownSectionProps {
  byMerchant: VoucherMerchantKpi[];
  byPromotion: VoucherPromotionKpi[];
  selectedMerchantId: string;
  selectedPromotionId: string;
  isLoading: boolean;
  isRefreshing: boolean;
  onSelectMerchant: (merchantId: string) => void;
  onSelectPromotion: (promotionId: string, merchantId: string) => void;
}

type BreakdownTab = 'merchant' | 'promotion';

export const VoucherBreakdownSection: React.FC<VoucherBreakdownSectionProps> = ({
  byMerchant,
  byPromotion,
  selectedMerchantId,
  selectedPromotionId,
  isLoading,
  isRefreshing,
  onSelectMerchant,
  onSelectPromotion,
}) => {
  const [activeTab, setActiveTab] = useState<BreakdownTab>('merchant');

  const items = activeTab === 'merchant' ? byMerchant : byPromotion;

  return (
    <section
      className={clsx(
        'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-sm overflow-hidden transition-opacity duration-200',
        isRefreshing && 'opacity-80',
      )}
    >
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-champagne-gold flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Conversión por comercio y promoción
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hacé clic en una fila para filtrar el tablero y la auditoría
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('merchant')}
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              activeTab === 'merchant'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-champagne-gold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <Store className="w-3.5 h-3.5" />
            Por comercio ({byMerchant.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('promotion')}
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
              activeTab === 'promotion'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-champagne-gold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white',
            )}
          >
            <Tag className="w-3.5 h-3.5" />
            Por promoción ({byPromotion.length})
          </button>
        </div>
      </div>

      {isLoading && items.length === 0 ? (
        <div className="p-6 space-y-3 animate-pulse">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No hay actividad de cupones para los filtros seleccionados
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Probá ampliando el rango de fechas o quitando filtros de comercio/promoción.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-5">
                  {activeTab === 'merchant' ? 'Comercio' : 'Promoción'}
                </th>
                <th className="py-3 px-4 text-right">Emitidos</th>
                <th className="py-3 px-4 text-right">Canjeados</th>
                <th className="py-3 px-4 text-right">Vigentes</th>
                <th className="py-3 px-4 text-right">Vencidos</th>
                <th className="py-3 px-5 text-right w-48">Conversión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {activeTab === 'merchant'
                ? byMerchant.map((row) => {
                    const isSelected = selectedMerchantId === row.merchantId;
                    return (
                      <tr
                        key={row.merchantId}
                        onClick={() =>
                          onSelectMerchant(isSelected ? '' : row.merchantId)
                        }
                        className={clsx(
                          'cursor-pointer transition-colors',
                          isSelected
                            ? 'bg-amber-50/70 dark:bg-champagne-gold/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50',
                        )}
                      >
                        <td className="py-3 px-5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {row.merchantName}
                          </p>
                          {row.merchantCategory && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {row.merchantCategory}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {row.totalIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.totalRedeemed.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 text-right text-sky-600 dark:text-sky-400 tabular-nums">
                          {row.totalActiveIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 text-right text-amber-600 dark:text-amber-400 tabular-nums">
                          {row.totalExpired.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-5">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="w-20 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, row.conversionRatePercent))}%`,
                                }}
                              />
                            </div>
                            <span className="font-semibold text-slate-900 dark:text-white tabular-nums w-12 text-right">
                              {row.conversionRatePercent.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                : byPromotion.map((row) => {
                    const isSelected = selectedPromotionId === row.promotionId;
                    return (
                      <tr
                        key={row.promotionId}
                        onClick={() =>
                          onSelectPromotion(
                            isSelected ? '' : row.promotionId,
                            row.merchantId,
                          )
                        }
                        className={clsx(
                          'cursor-pointer transition-colors',
                          isSelected
                            ? 'bg-amber-50/70 dark:bg-champagne-gold/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50',
                        )}
                      >
                        <td className="py-3 px-5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {row.promotionTitle}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {row.merchantName}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {row.totalIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.totalRedeemed.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 text-right text-sky-600 dark:text-sky-400 tabular-nums">
                          {row.totalActiveIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-4 text-right text-amber-600 dark:text-amber-400 tabular-nums">
                          {row.totalExpired.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3 px-5">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="w-20 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, row.conversionRatePercent))}%`,
                                }}
                              />
                            </div>
                            <span className="font-semibold text-slate-900 dark:text-white tabular-nums w-12 text-right">
                              {row.conversionRatePercent.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
