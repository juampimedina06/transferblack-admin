import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { extractApiErrorMessage } from '../../core/api/adminApi';
import { updateFarePolicy, type FarePolicy } from '../../core/settings/pricingSettings.api';

const fields = [
  { name: 'final_adjustment_percent', label: 'Ajuste final (%)', digits: 3 },
  { name: 'long_distance_daytime_rate', label: 'Tarifa de día (ARS/km)', digits: 7 },
  { name: 'long_distance_nighttime_rate', label: 'Tarifa de noche (ARS/km)', digits: 7 },
] as const;

export function FarePolicyCard({ policy }: { policy: FarePolicy }) {
  const [draft, setDraft] = useState(policy);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: updateFarePolicy,
    onSuccess: (saved) => {
      setDraft(saved);
      void queryClient.invalidateQueries({ queryKey: ['pricing-settings'] });
    },
  });
  const payload = {
    final_adjustment_percent: draft.final_adjustment_percent.trim().replace(',', '.'),
    long_distance_daytime_rate: draft.long_distance_daytime_rate.trim().replace(',', '.'),
    long_distance_nighttime_rate: draft.long_distance_nighttime_rate.trim().replace(',', '.'),
  };
  const isValid = fields.every(({ name, digits }) => {
    const value = payload[name];
    if (!new RegExp('^\\d{1,' + digits + '}(\\.\\d{1,2})?$').test(value)) return false;
    return name === 'final_adjustment_percent' ? Number(value) <= 100 : Number(value) > 0;
  });
  const changed = fields.some(({ name }) => Number(payload[name]) !== Number(policy[name]));

  return (
    <section className="tb-admin-card rounded-2xl p-5 sm:p-6 space-y-3">
      <h2 className="text-base font-semibold text-gray-900 dark:text-white">Ajuste general y viajes de más de 30 km</h2>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        El ajuste se aplica al total de las cotizaciones nuevas, con cualquier medio de pago. Ayuda a cubrir
        costos de procesamiento, como la comisión de Mercado Pago. No es un cargo separado al pasajero.
      </p>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Si el viaje supera los 30 km, la tarifa por kilómetro se aplica a toda la distancia antes del ajuste.
        Los precios ingresados manualmente no cambian.
      </p>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        if (isValid && changed && !mutation.isPending) mutation.mutate(payload);
      }}>
        <fieldset className="grid gap-3 sm:grid-cols-3" disabled={mutation.isPending}>
          {fields.map(({ name, label }) => (
            <label key={name} className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              {label}
              <input inputMode="decimal" value={draft[name]} onChange={(event) => {
                setDraft({ ...draft, [name]: event.target.value });
                mutation.reset();
              }} className="mt-1 block w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-card text-gray-900 dark:text-white" />
            </label>
          ))}
        </fieldset>
        {!isValid && <p role="alert" className="text-xs text-red-600">Usá un ajuste entre 0 y 100 % y tarifas por kilómetro positivas, con hasta dos decimales.</p>}
        {mutation.isError && <p role="alert" className="text-xs text-red-600">{extractApiErrorMessage(mutation.error, 'No pudimos guardar las tarifas.')}</p>}
        {mutation.isSuccess && <p role="status" className="text-xs text-emerald-600">Cambios guardados para las próximas cotizaciones.</p>}
        <div className="flex justify-end">
          <button type="submit" disabled={!isValid || !changed || mutation.isPending}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-champagne-gold text-obsidian disabled:opacity-45">
            {mutation.isPending ? 'Guardando…' : 'Guardar ajuste general'}
          </button>
        </div>
      </form>
    </section>
  );
}
