import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save } from 'lucide-react';

import { getDispatchSettings, updateDispatchSettings } from '../../core/settings/pricingSettings.api';
import { extractApiErrorMessage } from '../../core/api/adminApi';

const MIN_KM = 0.5;
const MAX_KM = 50;

const formatKm = (meters: number) =>
  `${(meters / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} km`;

const RadiusForm: React.FC<{ currentMeters: number }> = ({ currentMeters }) => {
  const queryClient = useQueryClient();
  const initialKm = String(currentMeters / 1000).replace('.', ',');
  const [km, setKm] = useState(initialKm);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const mutation = useMutation({
    mutationFn: updateDispatchSettings,
    onSuccess: (saved) => {
      setFeedback({
        type: 'ok',
        text: `Guardado: ${formatKm(saved.default_search_radius_meters)}. Rige para los próximos pedidos.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['dispatch-settings'] });
    },
    onError: (error) =>
      setFeedback({ type: 'error', text: extractApiErrorMessage(error, 'No pudimos guardar el radio.') }),
  });

  const parsedKm = Number(km.replace(',', '.'));
  const isValid = Number.isFinite(parsedKm) && parsedKm >= MIN_KM && parsedKm <= MAX_KM;
  const isDirty = isValid ? Math.round(parsedKm * 1000) !== currentMeters : km !== initialKm;

  const reset = () => {
    setKm(initialKm);
    setFeedback(null);
  };

  const save = () => {
    if (!isValid) {
      setFeedback({
        type: 'error',
        text: `El radio tiene que estar entre ${MIN_KM.toLocaleString('es-AR')} y ${MAX_KM} km.`,
      });
      return;
    }
    const meters = Math.round(parsedKm * 1000);
    if (meters === currentMeters) {
      setFeedback({ type: 'ok', text: 'No hay cambios para guardar.' });
      return;
    }
    setFeedback(null);
    mutation.mutate(meters);
  };

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="dispatch-radius-km"
          className="block text-[10.5px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2"
        >
          Radio de búsqueda
        </label>
        <div className="flex items-center gap-2.5">
          <input
            id="dispatch-radius-km"
            inputMode="decimal"
            value={km}
            onChange={(event) => {
              setKm(event.target.value);
              if (feedback) setFeedback(null);
            }}
            onKeyDown={(event) => event.key === 'Enter' && save()}
            className="flex-1 px-3.5 py-2.5 text-sm font-semibold tabular-nums rounded-xl border border-gray-200 dark:border-dark-border bg-gray-50/70 dark:bg-dark-card text-gray-900 dark:text-white focus:outline-none focus:border-champagne-gold transition-colors"
          />
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">km</span>
        </div>
        <p className="text-[11.5px] text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
          Entre {MIN_KM.toLocaleString('es-AR')} y {MAX_KM} km. Un radio más grande alcanza más choferes, aunque pueden tardar más en llegar.
        </p>
      </div>

      {feedback && (
        <p
          className={`text-xs font-medium ${
            feedback.type === 'ok'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-red-600 dark:text-red-400'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06] flex items-center justify-end gap-2">
        {isDirty && (
          <button
            type="button"
            onClick={reset}
            disabled={mutation.isPending}
            className="px-4 py-2 rounded-full text-xs font-semibold border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Cancelar
          </button>
        )}
        <button
          type="button"
          onClick={save}
          disabled={mutation.isPending || !isDirty}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-champagne-gold text-obsidian hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          {mutation.isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          Guardar radio
        </button>
      </div>
    </div>
  );
};

/** Radio con el que el despacho busca choferes cerca del punto de subida. */
export const DispatchRadiusCard: React.FC = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dispatch-settings'],
    queryFn: getDispatchSettings,
  });

  return (
    <section className="bg-white dark:bg-dark-surface rounded-2xl border border-gray-200/80 dark:border-dark-border p-5 sm:p-6 shadow-sm space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Búsqueda de choferes
          </h2>
          {data && (
            <span className="text-[11px] font-medium text-gray-400 dark:text-gray-500 tabular-nums">
              Actual: {formatKm(data.default_search_radius_meters)}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Distancia máxima desde el punto de subida para ofrecer viajes a choferes conectados.
        </p>
        <div className="h-px mt-4 bg-gradient-to-r from-champagne-gold/45 via-champagne-gold/15 to-transparent" />
      </div>

      {isLoading && (
        <p className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 py-2">
          <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" /> Cargando...
        </p>
      )}
      {isError && (
        <button
          type="button"
          onClick={() => refetch()}
          className="text-xs font-medium text-red-600 dark:text-red-400 underline cursor-pointer"
        >
          No pudimos cargar el radio. Reintentar
        </button>
      )}
      {data && (
        <RadiusForm
          key={data.default_search_radius_meters}
          currentMeters={data.default_search_radius_meters}
        />
      )}
    </section>
  );
};
