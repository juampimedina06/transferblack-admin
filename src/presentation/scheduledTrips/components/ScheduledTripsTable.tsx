import React, { useMemo } from 'react';
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { Inbox, Loader2, Repeat } from 'lucide-react';
import { TripsBadge } from '../../trips/components/TripsBadge';
import { ScheduledTripPaymentBadge } from './ScheduledTripPaymentBadge';
import type { ScheduledTrip, ScheduledTripPagination } from '../../../core/scheduledTrips/scheduledTrip.api';
import { formatArgentineDateTime } from '../../../core/scheduledTrips/shared';

interface ScheduledTripsTableProps {
  trips: ScheduledTrip[];
  pagination: ScheduledTripPagination | undefined;
  isLoading: boolean;
  isFetching?: boolean;
  isPlaceholderData?: boolean;
  isError: boolean;
  onPageChange: (page: number) => void;
  onSelectTrip: (trip: ScheduledTrip) => void;
}

const columnHelper = createColumnHelper<ScheduledTrip>();

function formatCurrency(amount: string, currency = 'ARS') {
  const num = parseFloat(amount);
  if (Number.isNaN(num)) return '—';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency || 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export const ScheduledTripsTable: React.FC<ScheduledTripsTableProps> = ({
  trips,
  pagination,
  isLoading,
  isFetching,
  isPlaceholderData,
  isError,
  onPageChange,
  onSelectTrip,
}) => {
  const columns = useMemo(
    () => [
      columnHelper.accessor('scheduled_at', {
        header: 'RETIRO',
        cell: ({ row }) => {
          const isRecurring = Boolean(
            row.original.recurring_schedule_id ||
              (row.original as { recurringScheduleId?: string }).recurringScheduleId,
          );
          return (
            <div className="whitespace-nowrap">
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white tabular-nums leading-snug">
                {formatArgentineDateTime(row.original.scheduled_at)}
              </p>
              <p className="text-[11px] mt-0.5 text-gray-500 dark:text-gray-400">
                {isRecurring ? (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-champagne-gold">
                    <Repeat className="w-3 h-3" /> Abono
                  </span>
                ) : (
                  'Suelto'
                )}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('passenger', {
        header: 'PASAJERO / CHOFER',
        cell: ({ row }) => {
          const passenger = row.original.passenger;
          const driver = row.original.reserved_driver;
          const name = `${passenger.first_name} ${passenger.last_name}`.trim() || passenger.email;
          return (
            <div className="max-w-[190px]">
              <p
                className="truncate text-[13px] font-semibold text-gray-900 dark:text-white leading-snug"
                title={name}
              >
                {name}
              </p>
              <p className="truncate text-[11.5px] mt-0.5 text-gray-500 dark:text-gray-400">
                {driver ? (
                  `${driver.first_name} ${driver.last_name}`
                ) : (
                  <span className="italic text-gray-400 dark:text-gray-500">Sin chofer</span>
                )}
              </p>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: 'route',
        header: 'ORIGEN → DESTINO',
        cell: ({ row }) => {
          const { origin, destination } = row.original;
          return (
            <div
              className="flex max-w-[260px] lg:max-w-[300px] items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300"
              title={`${origin.address} → ${destination.address}`}
            >
              <span className="truncate">{origin.address}</span>
              <span className="shrink-0 text-gray-400 dark:text-gray-500">→</span>
              <span className="truncate">{destination.address}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor('agreed_fare', {
        header: 'PRECIO',
        cell: (info) => {
          const tollsNum = Number(info.row.original.tolls_amount ?? 0);
          return (
            <div className="whitespace-nowrap">
              <span className="text-[13px] font-semibold text-gray-900 dark:text-white tabular-nums">
                {formatCurrency(info.getValue(), info.row.original.currency)}
              </span>
              {tollsNum > 0 && (
                <p className="text-[10.5px] text-amber-700 dark:text-champagne-gold tabular-nums">
                  Incl. peaje {formatCurrency(info.row.original.tolls_amount ?? '0', info.row.original.currency)}
                </p>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('status', {
        header: 'ESTADO / COBRO',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <TripsBadge status={row.original.status} />
            <ScheduledTripPaymentBadge
              prepaidAt={row.original.prepaid_at}
              paymentMethod={row.original.payment_method}
            />
          </div>
        ),
      }),
    ],
    [],
  );

  const table = useReactTable({
    data: trips,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  if (isError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/40 dark:bg-red-950/20">
        <p className="font-medium text-red-600 dark:text-red-400">
          Ocurrió un error al cargar los viajes reservados.
        </p>
      </div>
    );
  }

  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.total_pages ?? 1;
  const total = pagination?.total ?? 0;

  const showSkeleton = isLoading || isPlaceholderData;

  return (
    <div className="tb-admin-card flex w-full flex-col overflow-hidden rounded-2xl transition-colors">
      {isFetching && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-champagne-gold/20 overflow-hidden z-20">
          <div className="h-full bg-champagne-gold animate-pulse" />
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-gray-100 bg-gray-50/50 dark:border-dark-border dark:bg-white/[0.02]"
              >
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="whitespace-nowrap px-5 py-3.5 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
            {showSkeleton ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((_, j) => (
                    <td key={j} className="px-5 py-4">
                      <div className="h-4 w-24 rounded bg-gray-200 dark:bg-white/10" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-14 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="mb-3 h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      No hay viajes reservados
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Ajustá los filtros o creá una reserva nueva.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelectTrip(row.original)}
                  className="cursor-pointer text-gray-800 transition-colors hover:bg-gray-50/70 dark:text-gray-200 dark:hover:bg-white/[0.03]"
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

      <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 bg-transparent px-5 py-3.5 text-xs dark:border-dark-border sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="text-gray-500 dark:text-gray-400">
            {total} viaje{total === 1 ? '' : 's'} reservado{total === 1 ? '' : 's'}
          </span>
          {isFetching && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-champagne-gold animate-fade-in">
              <Loader2 className="w-3 h-3 animate-spin" />
              Cargando...
            </span>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || isFetching}
              className="rounded-lg border border-gray-200 px-3 py-1 text-xs text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-dark-border dark:text-gray-300 dark:hover:bg-white/5 cursor-pointer"
            >
              Anterior
            </button>
            <span className="px-2 text-gray-500 dark:text-gray-400">
              Página {currentPage} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || isFetching}
              className="rounded-lg border border-gray-200 px-3 py-1 text-xs text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-dark-border dark:text-gray-300 dark:hover:bg-white/5 cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
