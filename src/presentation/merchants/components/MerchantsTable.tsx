import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  KeyRound,
  MapPin,
  Pencil,
  Power,
  Store,
  Tag,
} from 'lucide-react';
import { Button } from '../../components/common';
import type {
  MerchantItem,
  PaginatedMerchantsListResponse,
} from '../../../core/merchants/interfaces/merchant.interface';

interface MerchantsTableProps {
  data: PaginatedMerchantsListResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  currentPage: number;
  busyMerchantId: string | null;
  onPageChange: (page: number) => void;
  onEdit: (merchant: MerchantItem) => void;
  onToggleActive: (merchant: MerchantItem) => void;
  onRotateApiKey: (merchant: MerchantItem) => void;
  onCreatePromotionForMerchant: (merchant: MerchantItem) => void;
}

export const MerchantsTable: React.FC<MerchantsTableProps> = ({
  data,
  isLoading,
  isError,
  currentPage,
  busyMerchantId,
  onPageChange,
  onEdit,
  onToggleActive,
  onRotateApiKey,
  onCreatePromotionForMerchant,
}) => {
  if (isError) {
    return (
      <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-xl border border-red-200 dark:border-red-900/40 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">
          Ocurrió un error al cargar los comercios.
        </p>
        <p className="text-sm text-red-500 dark:text-red-400/80 mt-1">
          Intentá nuevamente en unos segundos.
        </p>
      </div>
    );
  }

  const rows = data?.data ?? [];
  const totalPages = Math.max(1, data?.pagination?.totalPages ?? 1);

  return (
    <div className="bg-white dark:bg-dark-surface rounded-xl shadow-sm border border-gray-200/80 dark:border-dark-border flex flex-col w-full overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/60 dark:bg-dark-card">
              <th className="px-5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Comercio
              </th>
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Rubro
              </th>
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Ubicación y contacto
              </th>
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                Estado
              </th>
              <th className="px-5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap text-right">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-44" /></td>
                  <td className="py-4 px-4"><div className="h-5 bg-gray-200 dark:bg-white/10 rounded-full w-24" /></td>
                  <td className="py-4 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-40" /></td>
                  <td className="py-4 px-4"><div className="h-5 bg-gray-200 dark:bg-white/10 rounded-full w-16" /></td>
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-32 ml-auto" /></td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-11 h-11 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      Todavía no hay comercios cargados
                    </p>
                    <p className="text-sm mt-0.5 max-w-md">
                      Creá tu primer comercio adherido para empezar a publicar promociones y emitir vouchers.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((merchant) => {
                const isBusy = busyMerchantId === merchant.id;

                return (
                  <tr
                    key={merchant.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {merchant.logoUrl ? (
                          <img
                            src={merchant.logoUrl}
                            alt={merchant.name}
                            loading="lazy"
                            width={40}
                            height={40}
                            className="w-10 h-10 rounded-xl object-cover border border-gray-200 dark:border-dark-border bg-white shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 border border-champagne-gold/30 text-champagne-gold flex items-center justify-center shrink-0">
                            <Store className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-gray-900 dark:text-white truncate">
                            {merchant.name}
                          </p>
                          <p className="text-[11px] font-mono text-gray-400 truncate">
                            /{merchant.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 border border-gray-200/80 dark:border-white/10">
                        {merchant.category || 'Sin rubro'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 max-w-xs">
                      {merchant.address ? (
                        <p className="text-xs text-gray-700 dark:text-gray-300 flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{merchant.address}</span>
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400">Sin dirección</p>
                      )}
                      {(merchant.contactEmail || merchant.contactPhone) && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                          {[merchant.contactEmail, merchant.contactPhone].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {merchant.isActive ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200 dark:bg-white/10 dark:text-gray-400 dark:border-white/10">
                          <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                          Inactivo
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {merchant.isActive && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            leftIcon={<Tag className="w-3.5 h-3.5" />}
                            disabled={isBusy}
                            onClick={() => onCreatePromotionForMerchant(merchant)}
                          >
                            Crear promo
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(merchant)}
                          disabled={isBusy}
                          title="Editar comercio"
                          aria-label={`Editar ${merchant.name}`}
                          className="p-2 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRotateApiKey(merchant)}
                          disabled={isBusy}
                          title="Generar / rotar API Key de canje"
                          aria-label={`Generar API Key para ${merchant.name}`}
                          className="p-2 rounded-lg text-amber-600 hover:text-amber-700 dark:text-champagne-gold hover:bg-amber-50 dark:hover:bg-champagne-gold/10 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleActive(merchant)}
                          disabled={isBusy}
                          title={merchant.isActive ? 'Desactivar comercio' : 'Reactivar comercio'}
                          aria-label={
                            merchant.isActive
                              ? `Desactivar ${merchant.name}`
                              : `Reactivar ${merchant.name}`
                          }
                          className={`p-2 rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${
                            merchant.isActive
                              ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10'
                              : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-gray-100 dark:border-dark-border flex items-center justify-between gap-4 bg-gray-50/40 dark:bg-dark-card/60">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Página{' '}
            <span className="font-semibold text-gray-900 dark:text-white">{currentPage}</span> de{' '}
            <span className="font-semibold text-gray-900 dark:text-white">{totalPages}</span>
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="secondary"
              size="sm"
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
              disabled={currentPage >= totalPages}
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
