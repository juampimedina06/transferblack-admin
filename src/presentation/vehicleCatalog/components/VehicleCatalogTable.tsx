import React from 'react';
import { Car, Images, Inbox, Star, Users } from 'lucide-react';
import { Button } from '../../components/common';
import {
  SEGMENT_LABEL_MAP,
  getPrimaryVehicleImageUrl,
  type VehicleCatalogModel,
} from '../../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';
import { VehicleColorCoverageDots } from './VehicleColorCoverageDots';

interface VehicleCatalogTableProps {
  models: VehicleCatalogModel[];
  isLoading: boolean;
  isRefreshing: boolean;
  isError: boolean;
  errorMessage?: string;
  busyModelId: string | null;
  onRetry: () => void;
  onToggleActive: (model: VehicleCatalogModel) => void;
  onEditModel: (model: VehicleCatalogModel) => void;
}

export const VehicleCatalogTable: React.FC<VehicleCatalogTableProps> = ({
  models,
  isLoading,
  isRefreshing,
  isError,
  errorMessage,
  busyModelId,
  onRetry,
  onToggleActive,
  onEditModel,
}) => {
  if (isError && models.length === 0) {
    return (
      <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-xl border border-red-200 dark:border-red-900/40 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">
          Ocurrió un error al cargar el catálogo de vehículos.
        </p>
        <p className="text-xs text-red-500 dark:text-red-400/80 mt-1">
          {errorMessage || 'Intentá nuevamente en unos segundos.'}
        </p>
        <div className="mt-4">
          <Button variant="danger" size="sm" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white dark:bg-dark-surface rounded-xl shadow-sm border border-gray-200/80 dark:border-dark-border flex flex-col w-full overflow-hidden transition-opacity duration-200 ${
        isRefreshing ? 'opacity-80' : ''
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/60 dark:bg-dark-card">
              <th className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Vehículo
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap hidden md:table-cell">
                Tipo / Plazas
              </th>
              <th className="px-3.5 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap hidden lg:table-cell">
                Cobertura de colores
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
            {isLoading && models.length === 0 ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-11 rounded-lg bg-gray-200 dark:bg-white/10 shrink-0" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-32 bg-gray-200 dark:bg-white/10 rounded" />
                        <div className="h-3 w-20 bg-gray-100 dark:bg-white/5 rounded" />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3.5 hidden md:table-cell">
                    <div className="h-4 w-24 bg-gray-200 dark:bg-white/10 rounded" />
                  </td>
                  <td className="py-3.5 px-3.5 hidden lg:table-cell">
                    <div className="h-4 w-40 bg-gray-200 dark:bg-white/10 rounded" />
                  </td>
                  <td className="py-3.5 px-3.5">
                    <div className="h-5 w-16 bg-gray-200 dark:bg-white/10 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-8 w-36 bg-gray-200 dark:bg-white/10 rounded-lg ml-auto" />
                  </td>
                </tr>
              ))
            ) : models.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-11 h-11 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      No se encontraron modelos
                    </p>
                    <p className="text-xs mt-1 max-w-sm">
                      Ajustá los filtros de marca, segmento o búsqueda, o agregá un nuevo modelo al catálogo.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              models.map((item) => {
                const primaryImg = getPrimaryVehicleImageUrl(item);
                const isBusy = busyModelId === item.id;
                const segmentLabel = SEGMENT_LABEL_MAP[item.segment] ?? item.segment;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    {/* Vehículo */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-24 h-11 rounded-lg bg-gradient-to-b from-[#1E1B27] to-[#0D0B12] border border-gray-200 dark:border-[#2E2B38] flex items-center justify-center overflow-hidden shrink-0 px-1.5">
                          {primaryImg ? (
                            <img
                              src={primaryImg}
                              alt={`${item.brand} ${item.model}`}
                              loading="lazy"
                              width={96}
                              height={44}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Car className="w-5 h-5 text-gray-500" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-[13px] font-bold text-gray-900 dark:text-white truncate">
                              {item.brand} {item.model}
                            </p>
                            {item.popular && (
                              <span
                                title="Modelo popular en Argentina"
                                className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-champagne-gold select-none"
                              >
                                <Star className="w-3 h-3 fill-current" />
                                Popular
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-mono text-gray-400 truncate mt-0.5">
                            {item.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Tipo / Plazas */}
                    <td className="px-3.5 py-3 whitespace-nowrap hidden md:table-cell">
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                        {item.vehicleType}
                        <span className="text-gray-400 font-normal"> · {segmentLabel}</span>
                      </p>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5 tabular-nums">
                        <Users className="w-3 h-3" />
                        {item.defaultSeats} {item.defaultSeats === 1 ? 'plaza' : 'plazas'}
                      </p>
                    </td>

                    {/* Cobertura de colores */}
                    <td className="px-3.5 py-3 whitespace-nowrap hidden lg:table-cell">
                      <VehicleColorCoverageDots model={item} />
                    </td>

                    {/* Estado + Toggle rápido */}
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.isActive}
                          aria-label={`${item.isActive ? 'Desactivar' : 'Activar'} ${item.brand} ${item.model}`}
                          disabled={isBusy}
                          onClick={() => onToggleActive(item)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold/60 ${
                            item.isActive
                              ? 'bg-emerald-500 dark:bg-emerald-500'
                              : 'bg-gray-300 dark:bg-white/15'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              item.isActive ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                        <span
                          className={`text-xs font-semibold select-none ${
                            item.isActive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {item.isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                    </td>

                    {/* Acciones */}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        leftIcon={<Images className="w-3.5 h-3.5" />}
                        onClick={() => onEditModel(item)}
                      >
                        Gestionar fotos / Editar
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
