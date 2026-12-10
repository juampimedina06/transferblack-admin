import React, { useState } from 'react';
import { Inbox } from 'lucide-react';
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

function formatConversionPercent(value: number): string {
  return `${value.toLocaleString('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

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
        'bg-white dark:bg-dark-surface rounded-2xl shadow-sm border border-gray-200/80 dark:border-dark-border overflow-hidden flex flex-col transition-opacity duration-200',
        isRefreshing && 'opacity-75',
      )}
    >
      <div className="px-5 py-4 border-b border-gray-100 dark:border-dark-border flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">
            {activeTab === 'merchant' ? 'Conversión por comercio' : 'Conversión por promoción'}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Tocá una fila para filtrar la auditoría
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-full bg-gray-100 dark:bg-dark-card border border-gray-200/80 dark:border-dark-border">
          <button
            type="button"
            onClick={() => setActiveTab('merchant')}
            className={clsx(
              'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              activeTab === 'merchant'
                ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-champagne-gold font-semibold shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200',
            )}
          >
            Comercios
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('promotion')}
            className={clsx(
              'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              activeTab === 'promotion'
                ? 'bg-white dark:bg-white/10 text-gray-900 dark:text-champagne-gold font-semibold shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200',
            )}
          >
            Promociones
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
        <div className="py-12 px-6 text-center my-auto">
          <Inbox className="w-8 h-8 mx-auto mb-2.5 text-gray-300 dark:text-gray-600" />
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            Sin movimiento en este filtro
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Ampliá las fechas o limpiá el filtro de comercio para ver todos los locales.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-white/[0.02]">
                <th className="px-5 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  {activeTab === 'merchant' ? 'Comercio' : 'Promoción'}
                </th>
                <th className="px-3 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">
                  Emitidos
                </th>
                <th className="px-3 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">
                  Canjeados
                </th>
                <th className="px-5 py-3 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right whitespace-nowrap">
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
                        onClick={() => onSelectMerchant(isSelected ? '' : row.merchantId)}
                        className={clsx(
                          'cursor-pointer transition-colors',
                          isSelected
                            ? 'bg-champagne-gold/10 dark:bg-champagne-gold/10'
                            : 'hover:bg-gray-50/80 dark:hover:bg-white/[0.03]',
                        )}
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2 min-w-0">
                            {isSelected && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-champagne-gold shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 dark:text-white truncate">
                                {row.merchantName}
                              </p>
                              {row.merchantCategory && (
                                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                                  {row.merchantCategory}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                          {row.totalIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-3 text-right font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.totalRedeemed.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-semibold text-gray-900 dark:text-white tabular-nums whitespace-nowrap">
                          {formatConversionPercent(row.conversionRatePercent)}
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
                          <div className="flex items-center gap-2 min-w-0">
                            {isSelected && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-champagne-gold shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-gray-900 dark:text-white truncate">
                                {row.promotionTitle}
                              </p>
                              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                                {row.merchantName}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                          {row.totalIssued.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-3 text-right font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.totalRedeemed.toLocaleString('es-AR')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-semibold text-gray-900 dark:text-white tabular-nums whitespace-nowrap">
                          {formatConversionPercent(row.conversionRatePercent)}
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
