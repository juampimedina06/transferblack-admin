import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Inbox, X } from 'lucide-react';
import { Badge, Button, Card } from '../components/common';
import { useGenderReports } from './hooks/useGenderReports';

const PAGE_SIZE = 20;

export const GenderReportsScreen: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const passengerId = searchParams.get('passenger_id') || undefined;

  const { data, isLoading, isError } = useGenderReports({
    page,
    limit: PAGE_SIZE,
    passenger_id: passengerId,
  });

  const goToPage = (next: number) =>
    setSearchParams((prev) => {
      prev.set('page', String(next));
      return prev;
    });

  const clearPassengerFilter = () =>
    setSearchParams((prev) => {
      prev.delete('passenger_id');
      prev.set('page', '1');
      return prev;
    });

  const reports = data?.reports ?? [];
  const pagination = data?.pagination;

  return (
    <div className="flex flex-col gap-5 w-full px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[18px] font-semibold text-gray-900 dark:text-white tracking-tight">
          Reportes de género
        </h1>
        {pagination && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10">
            {pagination.total} {pagination.total === 1 ? 'reporte' : 'reportes'}
          </span>
        )}
        {passengerId && (
          <Button type="button" variant="secondary" size="sm" leftIcon={<X className="w-3.5 h-3.5" />} onClick={clearPassengerFilter}>
            Quitar filtro por pasajero
          </Button>
        )}
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        Choferes que reportaron que el género del pasajero no coincide con el del viaje. Desde el
        detalle del pasajero podés suspender la cuenta.
      </p>

      {isError ? (
        <Card className="text-center text-sm text-red-600 dark:text-red-400">
          No pudimos cargar los reportes.
        </Card>
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-dark-border bg-gray-50/50 dark:bg-dark-card text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="px-4 h-[36px]">Fecha</th>
                  <th className="px-4">Viaje</th>
                  <th className="px-4">Chofer</th>
                  <th className="px-4">Pasajero</th>
                  <th className="px-4">Notas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-border">
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td colSpan={5} className="py-3.5 px-4">
                        <div className="h-4 bg-gray-200 dark:bg-white/10 rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : reports.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500 dark:text-gray-400">
                      <Inbox className="w-10 h-10 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                      No hay reportes de género.
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => (
                    <tr key={report.id} className="text-[13px] text-gray-800 dark:text-gray-200 align-top">
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {format(new Date(report.created_at), 'dd/MM/yyyy HH:mm', { locale: es })}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]" title={report.trip_id}>
                        {report.trip_id.slice(0, 8)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/conductores/${report.driver.id}`}
                          className="font-semibold text-champagne-gold hover:underline"
                        >
                          {report.driver.full_name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {report.passenger ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/pasajeros/${report.passenger.id}`}
                              className="font-semibold text-champagne-gold hover:underline"
                            >
                              {report.passenger.full_name}
                            </Link>
                            <Badge variant={report.passenger.gender_mismatch_report_count > 1 ? 'danger' : 'warning'}>
                              {report.passenger.gender_mismatch_report_count}{' '}
                              {report.passenger.gender_mismatch_report_count === 1 ? 'reporte' : 'reportes'}
                            </Badge>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-xs text-gray-600 dark:text-gray-300 break-words">
                        {report.notes || <span className="text-gray-400">-</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {pagination && pagination.total_pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 dark:border-dark-border text-xs text-gray-500 dark:text-gray-400">
              <span>
                Página {pagination.page} de {pagination.total_pages}
              </span>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" size="sm" disabled={pagination.page <= 1} onClick={() => goToPage(pagination.page - 1)} leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}>
                  Anterior
                </Button>
                <Button type="button" variant="secondary" size="sm" disabled={pagination.page >= pagination.total_pages} onClick={() => goToPage(pagination.page + 1)} rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default GenderReportsScreen;
