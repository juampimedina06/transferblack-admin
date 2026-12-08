import React, { useMemo, useState } from 'react';
import { FileText, Loader2, X } from 'lucide-react';

import { getPeriodSummary } from '../../../core/trips/actions/getPeriodSummary.action';
import type { PeriodSummaryParams } from '../../../core/trips/interfaces/periodSummary.interface';
import { DateRangeField } from '../../components/common/DateRangeField';
import { toLocalISODate, formatISODateAR } from '../../utils/dates';
import { buildPeriodSummaryPdf, periodSummaryFileName } from '../periodSummary/buildPeriodSummaryPdf';
import { defaultMonth, monthRange, validateRange, weekRange } from '../periodSummary/periodRange';

type Mode = 'month' | 'week' | 'custom' | 'trip';

const MODES: { key: Mode; label: string }[] = [
  { key: 'month', label: 'Mes' },
  { key: 'week', label: 'Semana' },
  { key: 'custom', label: 'Personalizado' },
  { key: 'trip', label: 'Viaje' },
];

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const FIELD_CLASS =
  'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card text-gray-900 dark:text-white';

const errorMessage = (error: unknown): string => {
  const err = error as { response?: { status?: number }; code?: string };
  const status = err?.response?.status;
  if (status === 404) return 'No encontramos un viaje con ese código.';
  if (status === 400) return 'Los datos del período no son válidos. Revisalos y probá de nuevo.';
  if (!err?.response) return 'No pudimos conectarnos con el servidor. Revisá tu conexión y probá de nuevo.';
  return 'No pudimos generar el resumen. Probá de nuevo.';
};

interface PeriodSummaryModalProps {
  onClose: () => void;
}

/** Elegir mes, semana, rango o viaje y bajar el resumen en PDF para facturar en ARCA. */
export const PeriodSummaryModal: React.FC<PeriodSummaryModalProps> = ({ onClose }) => {
  const initial = useMemo(() => defaultMonth(), []);
  const [mode, setMode] = useState<Mode>('month');
  const [month, setMonth] = useState(initial.month);
  const [year, setYear] = useState(initial.year);
  const [weekDay, setWeekDay] = useState(toLocalISODate(new Date()));
  const [custom, setCustom] = useState({ start: '', end: '' });
  const [tripCode, setTripCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const week = weekDay ? weekRange(weekDay) : null;

  const buildParams = (): PeriodSummaryParams | string => {
    if (mode === 'month') return monthRange(month, year);
    if (mode === 'week') return week ?? 'Elegí un día de la semana.';
    if (mode === 'custom') return validateRange(custom.start, custom.end) ?? { from: custom.start, to: custom.end };
    return tripCode.trim() ? { trip: tripCode.trim() } : 'Ingresá el código del viaje.';
  };

  const submit = async () => {
    const params = buildParams();
    if (typeof params === 'string') {
      setError(params);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const summary = await getPeriodSummary(params);
      buildPeriodSummaryPdf(summary).save(periodSummaryFileName(summary));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-dark-border">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Resumen de período</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-white" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          <div className="grid grid-cols-4 gap-1 rounded-lg bg-gray-100 dark:bg-dark-card p-1">
            {MODES.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => {
                  setMode(option.key);
                  setError(null);
                }}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === option.key
                    ? 'bg-white dark:bg-dark-surface text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {mode === 'month' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Mes</span>
                <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={FIELD_CLASS}>
                  {MONTHS.map((name, index) => (
                    <option key={name} value={index + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Año</span>
                <input type="number" value={year} min={2020} max={2100} onChange={(e) => setYear(Number(e.target.value))} className={FIELD_CLASS} />
              </label>
            </div>
          )}

          {mode === 'week' && (
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Cualquier día de la semana</span>
                <input type="date" value={weekDay} onChange={(e) => setWeekDay(e.target.value)} className={FIELD_CLASS} />
              </label>
              {week && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Semana del {formatISODateAR(week.from)} (lunes) al {formatISODateAR(week.to)} (domingo).
                </p>
              )}
            </div>
          )}

          {mode === 'custom' && (
            <DateRangeField label="Desde y hasta" start={custom.start} end={custom.end} onChange={setCustom} />
          )}

          {mode === 'trip' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Código del viaje</span>
              <input type="text" value={tripCode} onChange={(e) => setTripCode(e.target.value)} placeholder="Ej: TB-1234" className={FIELD_CLASS} />
            </label>
          )}

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 p-5 border-t border-gray-100 dark:border-dark-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-dark-border text-gray-700 dark:text-gray-200"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            {isLoading ? 'Generando…' : 'Generar PDF'}
          </button>
        </div>
      </div>
    </div>
  );
};
