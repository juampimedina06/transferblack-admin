import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Download, Search } from 'lucide-react';
import { Button } from '../components/common';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { usePassengers } from './hooks/usePassengers';
import { usePassengersKpis } from './hooks/usePassengersKpis';
import { PassengersKpisStrip } from './components/PassengersKpisStrip';
import { PassengersTopPodium } from './components/PassengersTopPodium';
import { PassengersTable } from './components/PassengersTable';
import {
  PASSENGER_LOYALTY_TIERS,
  PASSENGER_METRICS_PERIODS,
  PASSENGER_SORT_OPTIONS,
  type GetPassengersFilters,
  type PassengerAccountStatus,
  type PassengerListItem,
  type PassengerLoyaltyTier,
  type PassengerMetricsPeriod,
  type PassengerSortBy,
} from '../../core/passengers/interfaces/passenger.interface';

const STATUS_OPTIONS: Array<{ value: 'all' | PassengerAccountStatus; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'blocked', label: 'Bloqueados' },
  { value: 'deleted', label: 'Eliminados' },
];

const MIN_TRIPS_OPTIONS = [
  { value: '', label: 'Cualquier cant. de viajes' },
  { value: '1', label: 'Al menos 1 viaje' },
  { value: '5', label: '5+ viajes (Frecuentes)' },
  { value: '15', label: '15+ viajes (Oro)' },
  { value: '30', label: '30+ viajes (Black)' },
] as const;

const PAGE_SIZE = 15;

function escapeCsv(val: string | number | boolean | null | undefined): string {
  const raw = val === null || val === undefined ? '' : String(val);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function exportPassengersPageToCsv(rows: PassengerListItem[], period: PassengerMetricsPeriod) {
  const headers = [
    'nombre',
    'email',
    'telefono',
    'estado',
    'nivel',
    'viajes_completados',
    'viajes_cancelados',
    'tasa_cancelacion_pct',
    'gasto_total_ars',
    'ticket_promedio_ars',
    'ultimo_viaje',
    'en_riesgo',
  ];

  const lines = [
    headers.join(','),
    ...rows.map((p) =>
      [
        p.fullName,
        p.email ?? '',
        p.phone ?? '',
        p.status,
        p.loyaltyTier,
        p.completedTrips,
        p.cancelledTrips,
        p.cancellationRatePercent,
        p.totalSpent,
        p.avgTicket,
        p.lastTripAt ?? '',
        p.isAtRisk ? 'SI' : 'NO',
      ]
        .map(escapeCsv)
        .join(','),
    ),
  ];

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}\r\n`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pasajeros-ranking-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const PassengersScreen: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const statusParam = (searchParams.get('status') || 'all') as 'all' | PassengerAccountStatus;
  const searchParam = searchParams.get('search') || '';
  const periodParam = (searchParams.get('period') || '30d') as PassengerMetricsPeriod;
  const sortByParam = (searchParams.get('sortBy') || 'completedTrips') as PassengerSortBy;
  const orderParam = (searchParams.get('order') as 'asc' | 'desc') || 'desc';
  const tierParam = (searchParams.get('tier') || '') as '' | PassengerLoyaltyTier;
  const minTripsParam = searchParams.get('minTrips') || '';

  const [searchInput, setSearchInput] = useState(searchParam);
  const [prevSearchParam, setPrevSearchParam] = useState(searchParam);

  if (searchParam !== prevSearchParam) {
    setPrevSearchParam(searchParam);
    setSearchInput(searchParam);
  }

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams((prev) => {
        if (!value || value === 'all') {
          prev.delete(key);
        } else {
          prev.set(key, value);
        }
        if (key !== 'page') {
          prev.set('page', '1');
        }
        return prev;
      });
    },
    [setSearchParams],
  );

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchParam) return;
    const timer = window.setTimeout(() => {
      updateParam('search', trimmed || null);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchParam, updateParam]);

  const filters: GetPassengersFilters = useMemo(() => {
    const parsedMinTrips = minTripsParam ? Number.parseInt(minTripsParam, 10) : undefined;
    return {
      page: currentPage,
      limit: PAGE_SIZE,
      ...(statusParam !== 'all' ? { status: statusParam } : {}),
      ...(searchParam.trim() ? { search: searchParam.trim() } : {}),
      period: periodParam,
      sortBy: sortByParam,
      order: orderParam,
      ...(tierParam ? { tier: tierParam } : {}),
      ...(parsedMinTrips !== undefined && Number.isFinite(parsedMinTrips)
        ? { minTrips: parsedMinTrips }
        : {}),
    };
  }, [currentPage, statusParam, searchParam, periodParam, sortByParam, orderParam, tierParam, minTripsParam]);

  const passengersQuery = usePassengers(filters);
  const kpisQuery = usePassengersKpis(periodParam);

  const periodLabel =
    PASSENGER_METRICS_PERIODS.find((p) => p.value === periodParam)?.label ?? 'Últimos 30 días';

  const rows = passengersQuery.data?.data ?? [];

  return (
    <div className="flex flex-col gap-6 w-full px-4 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
            Pasajeros y Ranking
          </h1>
          {passengersQuery.data?.pagination && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
              <AnimatedNumber value={passengersQuery.data.pagination.totalCount} />
              <span>
                {passengersQuery.data.pagination.totalCount === 1 ? 'pasajero' : 'pasajeros'}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex gap-1.5 overflow-x-auto">
            {PASSENGER_METRICS_PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => updateParam('period', p.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  periodParam === p.value
                    ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                    : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            disabled={rows.length === 0}
            onClick={() => exportPassengersPageToCsv(rows, periodParam)}
          >
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* KPIs Strip */}
      <PassengersKpisStrip
        data={kpisQuery.data}
        isLoading={kpisQuery.isLoading}
        isRefreshing={kpisQuery.isFetching && kpisQuery.isPlaceholderData}
      />

      {/* Top 3 Podium */}
      <PassengersTopPodium
        topPassengers={kpisQuery.data?.topPassengers ?? []}
        periodLabel={periodLabel}
        isRefreshing={kpisQuery.isFetching && kpisQuery.isPlaceholderData}
      />

      {/* Filters Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1 xl:pb-0">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => updateParam('status', option.value)}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                statusParam === option.value
                  ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                  : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-none">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar nombre, email o tel..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Buscar pasajeros"
              className="w-full sm:w-56 pl-9 pr-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-champagne-gold"
            />
          </div>

          <select
            value={tierParam}
            onChange={(e) => updateParam('tier', e.target.value || null)}
            aria-label="Filtrar por nivel de fidelidad"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            <option value="">Todos los niveles</option>
            {PASSENGER_LOYALTY_TIERS.map((tier) => (
              <option key={tier.value} value={tier.value}>
                Nivel {tier.label}
              </option>
            ))}
          </select>

          <select
            value={minTripsParam}
            onChange={(e) => updateParam('minTrips', e.target.value || null)}
            aria-label="Filtrar por mínimo de viajes"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            {MIN_TRIPS_OPTIONS.map((opt) => (
              <option key={opt.value || 'any'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={sortByParam}
            onChange={(e) => updateParam('sortBy', e.target.value)}
            aria-label="Ordenar pasajeros por"
            className="px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:border-champagne-gold"
          >
            {PASSENGER_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Ordenar: {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => updateParam('order', orderParam === 'desc' ? 'asc' : 'desc')}
            title={orderParam === 'desc' ? 'Mayor a menor' : 'Menor a mayor'}
            aria-label={orderParam === 'desc' ? 'Orden descendente' : 'Orden ascendente'}
            className="p-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-gray-700 dark:text-gray-300 hover:border-champagne-gold/60 transition-colors cursor-pointer"
          >
            {orderParam === 'desc' ? (
              <ArrowDownWideNarrow className="w-4 h-4" />
            ) : (
              <ArrowUpNarrowWide className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Ranked Table */}
      <PassengersTable
        data={passengersQuery.data}
        isLoading={passengersQuery.isLoading}
        isRefreshing={passengersQuery.isFetching && passengersQuery.isPlaceholderData}
        isError={passengersQuery.isError}
        onPageChange={(page) => updateParam('page', String(page))}
        currentPage={currentPage}
        pageSize={PAGE_SIZE}
        sortBy={sortByParam}
        order={orderParam}
      />
    </div>
  );
};

export default PassengersScreen;
