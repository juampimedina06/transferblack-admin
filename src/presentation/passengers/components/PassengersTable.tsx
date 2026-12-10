import React from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type {
  PaginatedPassengersResponse,
  PassengerListItem,
  PassengerSortBy,
} from '../../../core/passengers/interfaces/passenger.interface';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import { PassengerStatusBadge } from './PassengerStatusBadge';
import { PassengerLoyaltyTierLabel } from './PassengerLoyaltyTierLabel';

interface PassengersTableProps {
  data: PaginatedPassengersResponse | undefined;
  isLoading: boolean;
  isRefreshing?: boolean;
  isError: boolean;
  onPageChange: (page: number) => void;
  currentPage: number;
  pageSize: number;
  sortBy: PassengerSortBy;
  order: 'asc' | 'desc';
}

const columnHelper = createColumnHelper<PassengerListItem>();

const formatArs = (value: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

export const PassengersTable: React.FC<PassengersTableProps> = ({
  data,
  isLoading,
  isRefreshing = false,
  isError,
  onPageChange,
  currentPage,
  pageSize,
  sortBy,
  order,
}) => {
  const navigate = useNavigate();

  const showRankNumbers =
    order === 'desc' && (sortBy === 'completedTrips' || sortBy === 'totalSpent');

  const columns = React.useMemo(
    () => [
      columnHelper.accessor('fullName', {
        header: showRankNumbers ? '# / PASAJERO' : 'PASAJERO',
        cell: ({ row }) => {
          const p = row.original;
          const rankPosition = (currentPage - 1) * pageSize + row.index + 1;

          return (
            <div className="flex items-center gap-2.5 min-w-0 max-w-[260px]">
              {showRankNumbers && (
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums ${
                    rankPosition === 1
                      ? 'bg-champagne-gold text-obsidian'
                      : rankPosition === 2
                        ? 'bg-gray-200 dark:bg-white/15 text-gray-800 dark:text-white'
                        : rankPosition === 3
                          ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300'
                          : 'text-gray-400 dark:text-gray-500'
                  }`}
                >
                  {rankPosition}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-[13px] font-semibold text-gray-900 dark:text-white truncate">
                    {p.fullName || 'Sin nombre'}
                  </p>
                  {p.isAtRisk && (
                    <span
                      title="Pasajero frecuente con más de 30 días sin viajar"
                      className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-400 shrink-0"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      En riesgo
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                  {[p.email, p.phone].filter(Boolean).join(' · ') || '-'}
                </p>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('completedTrips', {
        header: 'VIAJES Y GASTO',
        cell: ({ row }) => {
          const p = row.original;
          const completed = p.completedTrips ?? 0;
          const cancelled = p.cancelledTrips ?? 0;
          const totalSpent = p.totalSpent ?? 0;
          const cancelRate = p.cancellationRatePercent ?? 0;

          return (
            <div className="text-[12px] whitespace-nowrap">
              <div className="flex items-center gap-1.5 tabular-nums">
                <span className="font-bold text-gray-900 dark:text-white">
                  {completed} {completed === 1 ? 'viaje' : 'viajes'}
                </span>
                <span className="text-gray-300 dark:text-gray-600">·</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatArs(totalSpent)}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums mt-0.5">
                {cancelled > 0 ? (
                  <>
                    {cancelled} canc. ({cancelRate.toFixed(0)}%)
                  </>
                ) : (
                  'Sin cancelaciones'
                )}
                {p.avgTicket > 0 ? ` · Prom. ${formatArs(p.avgTicket)}` : ''}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('loyaltyTier', {
        header: 'NIVEL / ÚLTIMO VIAJE',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="text-[12px] whitespace-nowrap">
              <PassengerLoyaltyTierLabel tier={p.loyaltyTier} />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 tabular-nums mt-0.5">
                {p.lastTripAt
                  ? `Último: ${format(new Date(p.lastTripAt), 'dd/MM/yy', { locale: es })}`
                  : 'Sin viajes'}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: 'ESTADO',
        cell: (info) => <PassengerStatusBadge status={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/pasajeros/${row.original.id}`);
            }}
            className="text-[12.5px] font-semibold text-champagne-gold hover:text-yellow-600 transition-colors cursor-pointer"
            aria-label={`Ver detalle de ${row.original.fullName || row.original.email}`}
          >
            Ver detalle
          </button>
        ),
      }),
    ],
    [navigate, showRankNumbers, currentPage, pageSize],
  );

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.pagination.totalPages ?? -1,
  });

  if (isError) {
    return (
      <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-xl border border-red-200 dark:border-red-900/40 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">
          Ocurrió un error al cargar los pasajeros.
        </p>
        <p className="text-sm text-red-500 dark:text-red-400/80 mt-1">
          Verificá que el backend tenga habilitado el endpoint <code>/admin/passengers</code> o intentá nuevamente más tarde.
        </p>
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
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-gray-100 dark:border-dark-border bg-gray-50/60 dark:bg-dark-card"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-44" /></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-36" /></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-24" /></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-16" /></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-16" /></td>
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-12 h-12 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-base font-semibold text-gray-900 dark:text-white">
                      No se encontraron pasajeros
                    </p>
                    <p className="text-xs mt-1">
                      Ajustá los filtros de período, nivel, viajes mínimos o búsqueda.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => navigate(`/pasajeros/${row.original.id}`)}
                  className="hover:bg-gray-50/70 dark:hover:bg-white/[0.03] transition-colors cursor-pointer text-gray-800 dark:text-gray-200"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data?.pagination && data.pagination.totalPages > 0 && (
        <div className="px-4 py-3.5 border-t border-gray-100 dark:border-dark-border flex items-center justify-between bg-white dark:bg-dark-surface transition-colors">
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
            {data.pagination.totalCount === 1 ? 'pasajero' : 'pasajeros'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-2 border border-gray-200 dark:border-dark-border rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer transition-colors"
              aria-label="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= data.pagination.totalPages}
              className="p-2 border border-gray-200 dark:border-dark-border rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer transition-colors"
              aria-label="Página siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
