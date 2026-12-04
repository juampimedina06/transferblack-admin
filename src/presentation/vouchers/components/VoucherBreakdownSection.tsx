import React, { useState } from 'react';
import { Store, Tag, Inbox } from 'lucide-react';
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
        'bg-white dark:bg-dark-surface rounded-xl shadow-sm border border-gray-200/80 dark:border-dark-border overflow-hidden transition-all duration-200',
        isRefreshing && 'opacity-80',
      )}
    >
      <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            Conversión por comercio y promoción
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Hacé clic en una fila para filtrar el tablero y la auditoría
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('merchant')}
            className={clsx(
              'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              activeTab === 'merchant'
                ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5',
            )}
          >
            <Store className="w-3.5 h-3.5" />
            Por comercio ({byMerchant.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('promotion')}
            className={clsx(
              'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              activeTab === 'promotion'
                ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5',
            )}
          >
            <Tag className="w-3.5 h-3.5" />
            Por promoción ({byPromotion.length})
          </button>
        </div>
      </div>

      {isLoading && items.length === 0 ? (
        <div className="p-5 space-y-3 animate-pulse">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-10 rounded-lg bg-gray-100 dark:bg-white/5" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-10 px-6 text-center">
          <Inbox className="w-9 h-9 mx-auto mb-2.5 text-gray-300 dark:text-gray-600" />
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            Sin actividad para los filtros seleccionados
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Probá ampliando el rango de fechas o quitando filtros de comercio/promoción.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/60 dark:bg-dark-card">
                <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {activeTab === 'merchant' ? 'Comercio' : 'Promoción'}
                </th>
                <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right">
                  Emitidos
                </th>
                <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right">
                  Canjeados
                </th>
                <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right hidden lg:table-cell">
                  Vigentes
                </th>
                <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right hidden lg:table-cell">
                  Vencidos
                </th>
                <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right">
                  Conversión
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-sm">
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
                            ? 'bg-champagne-gold/10 dark:bg-champagne-gold/10'
                            : 'hover:bg-gray-50/80 dark:hover:bg-white/[0.03]',
                        )}
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {row.merchantName}
                          </p>
                          {row.merchantCategory && (
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {row.merchantCategory}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
                          {row.totalIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.totalRedeemed.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-3.5 text-right text-sky-600 dark:text-sky-400 tabular-nums hidden lg:table-cell">
                          {row.totalActiveIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-3.5 text-right text-amber-600 dark:text-amber-400 tabular-nums hidden lg:table-cell">
                          {row.totalExpired.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="w-20 h-1.5 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-champagne-gold transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, row.conversionRatePercent))}%`,
                                }}
                              />
                            </div>
                            <span className="font-semibold text-gray-900 dark:text-white tabular-nums w-12 text-right">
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
                            ? 'bg-champagne-gold/10 dark:bg-champagne-gold/10'
                            : 'hover:bg-gray-50/80 dark:hover:bg-white/[0.03]',
                        )}
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {row.promotionTitle}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {row.merchantName}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-gray-800 dark:text-gray-200 tabular-nums">
                          {row.totalIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.totalRedeemed.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-3.5 text-right text-sky-600 dark:text-sky-400 tabular-nums hidden lg:table-cell">
                          {row.totalActiveIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-3.5 text-right text-amber-600 dark:text-amber-400 tabular-nums hidden lg:table-cell">
                          {row.totalExpired.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="w-20 h-1.5 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden hidden sm:block">
                              <div
                                className="h-full rounded-full bg-champagne-gold transition-all duration-300"
                                style={{
                                  width: `${Math.min(100, Math.max(0, row.conversionRatePercent))}%`,
                                }}
                              />
                            </div>
                            <span className="font-semibold text-gray-900 dark:text-white tabular-nums w-12 text-right">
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
