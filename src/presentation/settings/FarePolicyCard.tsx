import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { extractApiErrorMessage } from '../../core/api/adminApi';
import { updateFarePolicy, type FarePolicy, type PricingSettings } from '../../core/settings/pricingSettings.api';

type FarePolicyField = keyof FarePolicy;

interface FieldConfig {
  name: FarePolicyField;
  label: string;
  digits: number;
}

interface FarePolicySectionProps {
  policy: FarePolicy;
  title: string;
  descriptions: string[];
  fields: readonly FieldConfig[];
  invalidMessage: string;
  submitLabel: string;
}

const normalize = (value: string) => value.trim().replace(',', '.');

const isValidField = ({ name, digits }: FieldConfig, value: string) => {
  if (!new RegExp('^\\d{1,' + digits + '}(\\.\\d{1,2})?$').test(value)) return false;
  return name === 'final_adjustment_percent' ? Number(value) <= 100 : Number(value) > 0;
};

/**
 * Edita una parte de la politica de tarifas. El backend recibe la politica completa,
 * asi que los campos que esta seccion no muestra se completan con lo ultimo guardado.
 */
function FarePolicySection({ policy, title, descriptions, fields, invalidMessage, submitLabel }: FarePolicySectionProps) {
  const pick = (source: FarePolicy) =>
    Object.fromEntries(fields.map(({ name }) => [name, source[name]])) as Partial<FarePolicy>;
  const [draft, setDraft] = useState(() => pick(policy));
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: updateFarePolicy,
    onSuccess: (saved) => {
      setDraft(pick(saved));
      // Se actualiza el cache al instante para que la otra seccion no guarde valores viejos.
      queryClient.setQueryData<PricingSettings>(['pricing-settings'], (old) => (old ? { ...old, fare_policy: saved } : old));
      void queryClient.invalidateQueries({ queryKey: ['pricing-settings'] });
    },
  });

  const values = Object.fromEntries(fields.map(({ name }) => [name, normalize(draft[name] ?? '')])) as Partial<FarePolicy>;
  const isValid = fields.every((field) => isValidField(field, values[field.name] ?? ''));
  const changed = fields.some(({ name }) => Number(values[name]) !== Number(policy[name]));
  const columns = fields.length === 1 ? 'sm:max-w-xs' : 'sm:grid-cols-2';

  return (
    <section className="tb-admin-card rounded-2xl p-5 sm:p-6 space-y-3">
      <h2 className="text-base font-semibold text-gray-900 dark:text-white">{title}</h2>
      {descriptions.map((text) => (
        <p key={text} className="text-xs text-gray-500 dark:text-gray-400">{text}</p>
      ))}
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        if (isValid && changed && !mutation.isPending) mutation.mutate({ ...policy, ...values });
      }}>
        <fieldset className={`grid gap-3 ${columns}`} disabled={mutation.isPending}>
          {fields.map(({ name, label }) => (
            <label key={name} className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              {label}
              <input inputMode="decimal" value={draft[name] ?? ''} onChange={(event) => {
                setDraft({ ...draft, [name]: event.target.value });
                mutation.reset();
              }} className="mt-1 block w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-dark-border bg-gray-50 dark:bg-dark-card text-gray-900 dark:text-white" />
            </label>
          ))}
        </fieldset>
        {!isValid && <p role="alert" className="text-xs text-red-600">{invalidMessage}</p>}
        {mutation.isError && <p role="alert" className="text-xs text-red-600">{extractApiErrorMessage(mutation.error, 'No pudimos guardar los cambios.')}</p>}
        {mutation.isSuccess && <p role="status" className="text-xs text-emerald-600">Cambios guardados para las próximas cotizaciones.</p>}
        <div className="flex justify-end">
          <button type="submit" disabled={!isValid || !changed || mutation.isPending}
            className="px-4 py-2 rounded-full text-xs font-semibold bg-champagne-gold text-obsidian disabled:opacity-45">
            {mutation.isPending ? 'Guardando…' : submitLabel}
          </button>
        </div>
      </form>
    </section>
  );
}

const adjustmentFields = [
  { name: 'final_adjustment_percent', label: 'Ajuste final (%)', digits: 3 },
] as const;

const longDistanceFields = [
  { name: 'long_distance_daytime_rate', label: 'Tarifa de día (ARS/km)', digits: 7 },
  { name: 'long_distance_nighttime_rate', label: 'Tarifa de noche (ARS/km)', digits: 7 },
] as const;

export function FarePolicyCards({ policy }: { policy: FarePolicy }) {
  return (
    <>
      <FarePolicySection
        policy={policy}
        title="Ajuste general"
        descriptions={[
          'Se aplica al total de las cotizaciones nuevas, con cualquier medio de pago. Ayuda a cubrir costos de procesamiento, como la comisión de Mercado Pago. No es un cargo separado al pasajero.',
          'Los precios ingresados manualmente no cambian.',
        ]}
        fields={adjustmentFields}
        invalidMessage="Usá un ajuste entre 0 y 100 %, con hasta dos decimales."
        submitLabel="Guardar ajuste"
      />
      <FarePolicySection
        policy={policy}
        title="Viajes de más de 30 km"
        descriptions={[
          'Si el viaje supera los 30 km, la tarifa por kilómetro se aplica a toda la distancia, antes del ajuste general. Hasta 30 km se mantiene la tarifa de cada categoría.',
        ]}
        fields={longDistanceFields}
        invalidMessage="Usá tarifas por kilómetro positivas, con hasta dos decimales."
        submitLabel="Guardar tarifas por km"
      />
    </>
  );
}
