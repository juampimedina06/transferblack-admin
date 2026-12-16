import React, { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDrivers } from './hooks/useDrivers';
import { DriversTable } from './components/DriversTable';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { AlertTriangle, Search, Wallet } from 'lucide-react';
import type { GetDriversFilters } from '../../core/drivers/interfaces/driver.interface';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'approved', label: 'Aprobados' },
  { value: 'suspended_debt', label: 'Pausados por Deuda' },
  { value: 'rejected', label: 'Rechazados' },
  { value: 'suspended', label: 'Suspendidos' },
];

const GENDER_PENDING_PARAM = 'gender_verification';

export const DriversScreen: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL state sync
  const currentPage = parseInt(searchParams.get('page') || '1', 10);
  const statusParam = searchParams.get('status') || 'all';
  const genderPending = searchParams.get(GENDER_PENDING_PARAM) === 'pending';
  const searchTerm = searchParams.get('search') || '';
  const orderParam = (searchParams.get('order') as 'asc' | 'desc') || 'desc';

  const filters: GetDriversFilters = {
    page: currentPage,
    limit: 10,
    ...(statusParam !== 'all' && { status: statusParam }),
    ...(searchTerm && { search: searchTerm }),
    ...(genderPending && { gender_verification: 'pending' as const }),
    order: orderParam,
  };

  const { data, isLoading, isError } = useDrivers(filters);

  const handlePageChange = useCallback((newPage: number) => {
    setSearchParams(prev => {
      prev.set('page', newPage.toString());
      return prev;
    });
  }, [setSearchParams]);

  const handleStatusChange = useCallback((newStatus: string) => {
    setSearchParams(prev => {
      if (newStatus === 'all') {
        prev.delete('status');
      } else {
        prev.set('status', newStatus);
      }
      prev.set('page', '1'); // Reset to page 1 on filter change
      return prev;
    });
  }, [setSearchParams]);

  const toggleGenderPending = useCallback(() => {
    setSearchParams(prev => {
      if (prev.get(GENDER_PENDING_PARAM) === 'pending') {
        prev.delete(GENDER_PENDING_PARAM);
      } else {
        prev.set(GENDER_PENDING_PARAM, 'pending');
      }
      prev.set('page', '1');
      return prev;
    });
  }, [setSearchParams]);

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchParams(prev => {
      if (!value) {
        prev.delete('search');
      } else {
        prev.set('search', value);
      }
      prev.set('page', '1'); // Reset to page 1 on search
      return prev;
    });
  }, [setSearchParams]);

  const toggleOrder = useCallback(() => {
    setSearchParams(prev => {
      prev.set('order', orderParam === 'desc' ? 'asc' : 'desc');
      prev.set('page', '1'); // Reset to page 1 when changing order
      return prev;
    });
  }, [setSearchParams, orderParam]);

  return (
    <div className="flex flex-col gap-6 w-full px-4 py-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-[18px] font-semibold text-gray-900 dark:text-white tracking-tight">Conductores</h1>
          {data?.pagination && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10">
              <AnimatedNumber value={data.pagination.totalCount} />
              <span>{data.pagination.totalCount === 1 ? 'conductor' : 'conductores'}</span>
            </span>
          )}
        </div>
        
        <div className="flex w-full sm:w-auto items-center relative gap-3">
          <div className="relative w-full sm:w-auto">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Buscar por nombre o email..."
              value={searchTerm}
              onChange={handleSearch}
              className="w-full sm:w-72 pl-9 pr-4 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-champagne-gold/50 focus:border-champagne-gold transition-all shadow-sm"
            />
          </div>
          
          <button
            onClick={toggleOrder}
            className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors shadow-sm whitespace-nowrap"
            title="Alternar orden"
          >
            {orderParam === 'desc' ? 'Más recientes' : 'Más antiguos'}
          </button>
        </div>
      </div>

      {/* KPIs de mora de flota */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => handleStatusChange(statusParam === 'suspended_debt' ? 'all' : 'suspended_debt')}
          className={`tb-admin-card rounded-2xl p-4 text-left flex items-center justify-between gap-4 transition-all cursor-pointer ${
            statusParam === 'suspended_debt' ? 'ring-2 ring-red-500/60' : 'hover:border-red-400/50'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Pausados por deuda
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
              <AnimatedNumber value={data?.suspendedDebtCount ?? 0} />
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
              {statusParam === 'suspended_debt' ? 'Mostrando choferes pausados (clic para ver todos)' : 'Clic para filtrar choferes en mora'}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400 border border-red-200/70 dark:border-red-500/30">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </button>

        <div className="tb-admin-card rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Deuda total acumulada
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
              $<AnimatedNumber value={Number(data?.totalDebtAmount ?? 0)} decimals={2} />
            </p>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
              Comisiones en efectivo pendientes de cobro (ARS)
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 dark:bg-champagne-gold/15 text-amber-700 dark:text-champagne-gold border border-amber-200/70 dark:border-champagne-gold/30">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 hide-scrollbar">
        {STATUS_OPTIONS.map((option) => {
          const isDebtOption = option.value === 'suspended_debt';
          const debtCount = data?.suspendedDebtCount ?? 0;
          return (
            <button
              key={option.value}
              onClick={() => handleStatusChange(option.value)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                statusParam === option.value
                  ? isDebtOption
                    ? 'bg-red-600 text-white font-semibold shadow-sm'
                    : 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                  : isDebtOption && debtCount > 0
                    ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-500/30 hover:bg-red-100 dark:hover:bg-red-500/20'
                    : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5'
              }`}
            >
              <span>{option.label}</span>
              {isDebtOption && debtCount > 0 && (
                <span className="text-[11px] font-bold opacity-90">({debtCount})</span>
              )}
            </button>
          );
        })}
        <button
          onClick={toggleGenderPending}
          aria-pressed={genderPending}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
            genderPending
              ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
              : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-dashed border-gray-300 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5'
          }`}
        >
          Género pendiente de validar
        </button>
      </div>

      <DriversTable
        data={data}
        isLoading={isLoading}
        isError={isError}
        onPageChange={handlePageChange}
        currentPage={currentPage}
      />
    </div>
  );
};

export default DriversScreen;
