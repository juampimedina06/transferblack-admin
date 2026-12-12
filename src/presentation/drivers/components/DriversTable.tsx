import React from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { DriverListItem, PaginatedDriversResponse } from '../../../core/drivers/interfaces/driver.interface';
import { DriverBadge } from './DriverBadge';
import { DriverAvatar } from './DriverAvatar';
import { getDriverGenderLabel } from '../../../core/drivers/interfaces/gender-verification.interface';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(value);

interface DriversTableProps {
  data: PaginatedDriversResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  onPageChange: (page: number) => void;
  currentPage: number;
}

const columnHelper = createColumnHelper<DriverListItem>();

/** Estado de la reunion presencial como lo lee el operador (el backend lo manda en ingles). */
const MEETING_STATUS_LABELS: Record<string, string> = {
  scheduled: 'Agendada',
  rescheduled: 'Reprogramada',
  completed: 'Realizada',
  cancelled: 'Cancelada',
  no_show: 'No se presentó',
  pending: 'Pendiente',
};

export const DriversTable: React.FC<DriversTableProps> = ({
  data,
  isLoading,
  isError,
  onPageChange,
  currentPage,
}) => {
  const navigate = useNavigate();

  const columns = React.useMemo(() => [
    columnHelper.accessor('fullName', {
      header: 'CONDUCTOR',
      cell: ({ row }) => {
        const d = row.original;
        return (
          <div className="flex items-center gap-3 min-w-0 max-w-[260px]">
            <DriverAvatar fullName={d.fullName} avatarUrl={d.avatarUrl} size="sm" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-gray-900 dark:text-white truncate">
                {d.fullName}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                {[d.email, d.phone].filter(Boolean).join(' · ') || '-'}
              </p>
            </div>
          </div>
        );
      },
    }),
    columnHelper.accessor('createdAt', {
      header: 'POSTULACIÓN / REUNIÓN',
      cell: ({ row }) => {
        const d = row.original;
        const meeting = d.meetingStatus
          ? MEETING_STATUS_LABELS[d.meetingStatus as string] ?? d.meetingStatus
          : 'Sin agendar';
        return (
          <div className="text-[12px] text-gray-600 dark:text-gray-300">
            <p className="tabular-nums">
              {format(new Date(d.createdAt), 'dd/MM/yyyy', { locale: es })}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Reunión: {meeting}
            </p>
          </div>
        );
      },
    }),
    columnHelper.accessor('approvalStatus', {
      header: 'ESTADO',
      cell: (info) => <DriverBadge status={info.getValue()} />,
    }),
    columnHelper.display({
      id: 'gender',
      header: 'GÉNERO',
      cell: ({ row }) => {
        const { gender, genderVerifiedAt } = row.original;
        if (!gender) {
          return <span className="text-[12.5px] text-gray-400 dark:text-gray-500">-</span>;
        }
        return (
          <span
            className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
              genderVerifiedAt
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            }`}
            title={genderVerifiedAt ? 'Género validado' : 'Género pendiente de validar'}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                genderVerifiedAt ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400'
              }`}
            />
            {getDriverGenderLabel(gender)}
          </span>
        );
      },
    }),
    columnHelper.accessor('walletBalance', {
      header: 'SALDO',
      cell: ({ row }) => {
        const raw = row.original.walletBalance;
        if (raw == null || raw === '') {
          return <span className="text-[12.5px] text-gray-400 dark:text-gray-500">-</span>;
        }
        const balance = Number(raw);
        if (Number.isNaN(balance)) {
          return <span className="text-[12.5px] text-gray-400 dark:text-gray-500">-</span>;
        }
        if (balance < 0) {
          return (
            <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-red-600 dark:text-red-400 tabular-nums">
              {row.original.isCashRestricted && (
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
              )}
              {formatCurrency(balance)}
            </span>
          );
        }
        return (
          <span
            className={`text-[12.5px] font-medium tabular-nums ${
              balance > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-gray-600 dark:text-gray-300'
            }`}
          >
            {formatCurrency(balance)}
          </span>
        );
      },
    }),
    columnHelper.display({
      id: 'actions',
      header: '',
      cell: () => (
        <span className="text-[12.5px] font-semibold text-champagne-gold" aria-hidden="true">
          Ver →
        </span>
      ),
    }),
  ], [navigate]);

  const table = useReactTable({
    data: data?.data ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: data?.pagination.totalPages ?? -1,
  });

  if (isError) {
    return (
      <div className="bg-red-50 p-6 rounded-lg border border-red-200 text-center">
        <p className="text-red-600 font-medium">Ocurrió un error al cargar los conductores.</p>
        <p className="text-sm text-red-500 mt-1">Por favor, intente nuevamente más tarde.</p>
      </div>
    );
  }

  return (
    <div className="tb-admin-card rounded-2xl flex flex-col w-full overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-dark-card">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 h-[36px] text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap"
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
              // Loading Skeleton
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-40"></div></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-28"></div></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20"></div></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-20"></div></td>
                  <td className="py-3.5 px-4"><div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-12"></div></td>
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              // Empty State
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-gray-500 dark:text-gray-400">
                    <Inbox className="w-12 h-12 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-lg font-medium text-gray-900 dark:text-white">No se encontraron resultados</p>
                    <p className="text-sm">Ajustá los filtros o probá con otra búsqueda.</p>
                  </div>
                </td>
              </tr>
            ) : (
              // Data Rows
              table.getRowModel().rows.map((row) => {
                const rawBalance = row.original.walletBalance;
                const hasNegativeBalance =
                  rawBalance != null && rawBalance !== '' && Number(rawBalance) < 0;

                return (
                  <tr
                    key={row.id}
                    // Toda la fila abre el legajo (antes solo el boton "Revisar", que ademas quedaba cortado).
                    onClick={() => navigate(`/conductores/${row.original.id}`)}
                    onKeyDown={(event) => event.key === 'Enter' && navigate(`/conductores/${row.original.id}`)}
                    tabIndex={0}
                    role="link"
                    aria-label={`Ver legajo de ${row.original.fullName}`}
                    className={`cursor-pointer transition-colors h-[40px] ${
                      hasNegativeBalance
                        ? 'bg-red-50/75 hover:bg-red-100/70 dark:bg-red-950/25 dark:hover:bg-red-950/40 text-red-950 dark:text-red-100 border-l-2 border-l-red-500'
                        : 'hover:bg-gray-50/50 dark:hover:bg-white/5 text-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {data?.pagination && data.pagination.totalPages > 0 && (
        <div className="px-6 py-4 border-t border-gray-100 dark:border-dark-border flex items-center justify-between bg-transparent transition-colors">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Mostrando página <span className="font-medium text-gray-900 dark:text-white">{currentPage}</span> de{' '}
            <span className="font-medium text-gray-900 dark:text-white">{data.pagination.totalPages}</span>
            <span className="mx-2 text-gray-300 dark:text-gray-600">•</span>
            <span className="font-medium text-gray-900 dark:text-white">
              <AnimatedNumber value={data.pagination.totalCount} />
            </span>{' '}
            {data.pagination.totalCount === 1 ? 'conductor' : 'conductores'}
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || isLoading}
              className="p-2 border border-gray-200 dark:border-dark-border rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Página anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= data.pagination.totalPages || isLoading}
              className="p-2 border border-gray-200 dark:border-dark-border rounded-md text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
