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

  const isRankedOrder =
    order === 'desc' && (sortBy === 'completedTrips' || sortBy === 'totalSpent');

  const columns = React.useMemo(
    () => [
      columnHelper.display({
        id: 'rank',
        header: '#',
        cell: ({ row }) => {
          const position = (currentPage - 1) * pageSize + row.index + 1;
          return (
            <span
              className={`text-xs tabular-nums ${
                isRankedOrder && position === 1
                  ? 'font-bold text-amber-700 dark:text-champagne-gold'
                  : 'font-medium text-gray-400 dark:text-gray-500'
              }`}
            >
              {position}
            </span>
          );
        },
      }),
      columnHelper.accessor('fullName', {
        header: 'PASAJERO',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="min-w-0 max-w-[240px]">
              <div className="flex items-center gap-1.5">
                <p className="text-[13px] font-semibold text-gray-900 dark:text-white truncate leading-snug">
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
              <p className="text-[11.5px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                {[p.email, p.phone].filter(Boolean).join(' · ') || 'Sin datos de contacto'}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('loyaltyTier', {
        header: 'NIVEL',
        cell: ({ row }) => <PassengerLoyaltyTierLabel tier={row.original.loyaltyTier} />,
      }),
      columnHelper.accessor('completedTrips', {
        header: 'VIAJES',
        cell: ({ row }) => {
          const p = row.original;
          const completed = p.completedTrips ?? 0;
          const cancelled = p.cancelledTrips ?? 0;
          const cancelRate = p.cancellationRatePercent ?? 0;

          return (
            <div className="whitespace-nowrap tabular-nums">
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white leading-snug">
                {completed}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                {cancelled > 0
                  ? `${cancelled} canc. (${cancelRate.toFixed(0)}%)`
                  : 'Sin cancelaciones'}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('totalSpent', {
        header: 'GASTO ACUMULADO',
        cell: ({ row }) => {
          const p = row.original;
          const totalSpent = p.totalSpent ?? 0;
          return (
            <div className="whitespace-nowrap tabular-nums">
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white leading-snug">
                {formatArs(totalSpent)}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                {p.avgTicket > 0 ? `Prom. ${formatArs(p.avgTicket)}` : '—'}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('lastTripAt', {
        header: 'ÚLTIMO VIAJE',
        cell: ({ row }) => {
          const p = row.original;
          return (
            <div className="whitespace-nowrap">
              <p className="text-xs font-medium text-gray-800 dark:text-gray-200 tabular-nums leading-snug">
                {p.lastTripAt
                  ? format(new Date(p.lastTripAt), 'dd/MM/yyyy', { locale: es })
                  : '—'}
              </p>
              <div className="mt-1">
                <PassengerStatusBadge status={p.status} />
              </div>
            </div>
          );
        },
      }),
    ],
    [currentPage, pageSize, isRankedOrder],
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
      <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-2xl border border-red-200 dark:border-red-900/40 text-center">
        <p className="text-red-600 dark:text-red-400 font-medium">
          Ocurrió un error al cargar los pasajeros.
        </p>
        <p className="text-xs text-red-500 dark:text-red-400/80 mt-1">
          Verificá tu conexión o intentá nuevamente en unos segundos.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`bg-white dark:bg-dark-surface rounded-2xl shadow-sm border border-gray-200/80 dark:border-dark-border flex flex-col w-full overflow-hidden transition-opacity duration-200 ${
        isRefreshing ? 'opacity-75' : ''
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-white/[0.02]"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-5 py-3.5 text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap"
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
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-5" /></td>
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-40" /></td>
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-16" /></td>
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-14" /></td>
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-24" /></td>
                  <td className="py-4 px-5"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20" /></td>
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-10 h-10 mb-2.5 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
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
                    <td key={cell.id} className="px-5 py-4 whitespace-nowrap align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data?.pagination && data.pagination.totalCount > 0 && (
        <div className="px-5 py-3.5 border-t border-gray-100 dark:border-dark-border flex items-center justify-between bg-white dark:bg-dark-surface transition-colors">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            <span className="font-semibold text-gray-900 dark:text-white">
              <AnimatedNumber value={data.pagination.totalCount} />
            </span>{' '}
            {data.pagination.totalCount === 1 ? 'pasajero' : 'pasajeros'}
            {data.pagination.totalPages > 1 && (
              <>
                <span className="mx-2 text-gray-300 dark:text-gray-600">·</span>
                Página{' '}
                <span className="font-semibold text-gray-900 dark:text-white">{currentPage}</span>{' '}
                de{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  {data.pagination.totalPages}
                </span>
              </>
            )}
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
                className="p-1.5 border border-gray-200 dark:border-dark-border rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer transition-colors"
                aria-label="Página anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= data.pagination.totalPages}
                className="p-1.5 border border-gray-200 dark:border-dark-border rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-40 cursor-pointer transition-colors"
                aria-label="Página siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
