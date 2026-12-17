import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Loader2, Route } from 'lucide-react';
import clsx from 'clsx';

import {
  getPricingSettings,
  updateServiceTypePricing,
  type ServiceTypePricing,
  type ServiceTypePricingChanges,
} from '../../core/settings/pricingSettings.api';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import { FarePolicyCards } from './FarePolicyCard';
import { DispatchRadiusCard } from './DispatchRadiusCard';
import { DebtControlCard } from './DebtControlCard';
import { WorkspaceBackgroundCard } from './WorkspaceBackgroundCard';

type SettingsTab = 'general' | 'pricing' | 'finance' | 'dispatch' | 'appearance';

const money = (value: string | number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(Number(value));

/** "1.500,50" o "1500.50" -> "1500.50" (lo que espera el backend). */
const toApiAmount = (value: string) => {
  const trimmed = value.trim();
  return trimmed.includes(',') ? trimmed.replace(/\./g, '').replace(',', '.') : trimmed;
};

type FieldKey =
  | 'base_fare'
  | 'daytime_fraction_fare'
  | 'nighttime_fraction_fare'
  | 'minimum_fare'
  | 'platform_fee_percent';

const MONEY_FIELDS: { key: Exclude<FieldKey, 'platform_fee_percent'>; label: string; help: string }[] = [
  { key: 'base_fare', label: 'Bajada de bandera', help: 'Lo que cuesta subir al auto.' },
  { key: 'daytime_fraction_fare', label: 'Ficha diurna', help: 'Por cada fracción de distancia, de 6 a 22 h.' },
  { key: 'nighttime_fraction_fare', label: 'Ficha nocturna', help: 'Por cada fracción de distancia, de 22 a 6 h.' },
  {
    key: 'minimum_fare',
    label: 'Tarifa mínima',
    help: 'Ningún viaje cuesta menos. En 0 rige la mínima general.',
  },
];

const ROUTE_PREFERENCE_LABEL: Record<'fastest' | 'shortest', string> = {
  fastest: 'Ruta más rápida',
  shortest: 'Ruta más corta en km',
};

const isStandardServiceType = (serviceType: ServiceTypePricing): boolean =>
  serviceType.code.toLowerCase() === 'standard' ||
  serviceType.code.toLowerCase() === 'estandar' ||
  serviceType.route_preference === 'shortest';

const ServiceTypeCard: React.FC<{ serviceType: ServiceTypePricing; defaultMinimum: string }> = ({
  serviceType,
  defaultMinimum,
}) => {
  const queryClient = useQueryClient();

  const initialDraft = (): Record<FieldKey, string> => ({
    base_fare: serviceType.base_fare,
    daytime_fraction_fare: serviceType.daytime_fraction_fare,
    nighttime_fraction_fare: serviceType.nighttime_fraction_fare,
    minimum_fare: serviceType.minimum_fare,
    platform_fee_percent: serviceType.platform_fee_percent,
  });

  const [draft, setDraft] = useState<Record<FieldKey, string>>(initialDraft);
  const [fractionMeters, setFractionMeters] = useState(String(serviceType.distance_fraction_meters));
  const [isActive, setIsActive] = useState(serviceType.is_active);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const mutation = useMutation({
    mutationFn: (changes: ServiceTypePricingChanges) =>
      updateServiceTypePricing(serviceType.id, changes),
    onSuccess: () => {
      setFeedback({
        type: 'ok',
        text: 'Guardado. Rige para los viajes que se coticen desde ahora.',
      });
      void queryClient.invalidateQueries({ queryKey: ['pricing-settings'] });
    },
    onError: (error) =>
      setFeedback({ type: 'error', text: extractApiErrorMessage(error, 'No pudimos guardar.') }),
  });

  const computeChanges = (): ServiceTypePricingChanges => {
    const changes: ServiceTypePricingChanges = {};
    const allKeys: FieldKey[] = [
      'base_fare',
      'daytime_fraction_fare',
      'nighttime_fraction_fare',
      'minimum_fare',
      'platform_fee_percent',
    ];
    for (const key of allKeys) {
      const value = toApiAmount(draft[key]);
      if (value !== serviceType[key]) changes[key] = value;
    }
    const meters = Number(fractionMeters);
    if (meters !== serviceType.distance_fraction_meters) changes.distance_fraction_meters = meters;
    if (isActive !== serviceType.is_active) changes.is_active = isActive;
    return changes;
  };

  const hasChanges = Object.keys(computeChanges()).length > 0;

  const reset = () => {
    setDraft(initialDraft());
    setFractionMeters(String(serviceType.distance_fraction_meters));
    setIsActive(serviceType.is_active);
    setFeedback(null);
  };

  const save = () => {
    const changes = computeChanges();
    if (Object.keys(changes).length === 0) {
      setFeedback({ type: 'ok', text: 'No hay cambios para guardar.' });
      return;
    }
    if (
      (changes.platform_fee_percent || changes.minimum_fare || changes.base_fare) &&
      !window.confirm('¿Guardar la nueva tarifa? Cambia el precio de los viajes nuevos.')
    ) {
      return;
    }
    setFeedback(null);
    mutation.mutate(changes);
  };

  const routeLabel =
    ROUTE_PREFERENCE_LABEL[serviceType.route_preference ?? 'fastest'] ?? 'Ruta más rápida';
  const isStandard = isStandardServiceType(serviceType);

  return (
    <section className="tb-admin-card rounded-2xl p-5 sm:p-6">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Tarifas · {serviceType.name}
              </h2>
              <span
                className={clsx(
                  'inline-flex items-center gap-1 text-[11px] font-semibold',
                  serviceType.is_active
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-gray-500 dark:text-gray-400',
                )}
              >
                <span
                  className={clsx(
                    'w-1.5 h-1.5 rounded-full',
                    serviceType.is_active ? 'bg-emerald-500' : 'bg-gray-400',
                  )}
                />
                {serviceType.is_active ? 'Activa' : 'Inactiva'}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 font-medium text-gray-700 dark:text-gray-300">
                <Route className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
                {routeLabel}
              </span>
              <span className="text-gray-300 dark:text-white/20">·</span>
              <span>Valores que se aplican a cada viaje al cotizar.</span>
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="w-4 h-4 rounded accent-champagne-gold cursor-pointer"
            />
            Se ofrece a los pasajeros
          </label>
        </div>

        {isStandard && (
          <div className="mt-3 rounded-xl border border-amber-300/70 dark:border-amber-500/35 bg-amber-50/80 dark:bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Activá <strong>Estándar</strong> recién cuando las versiones nuevas de las apps de Pasajero y Conductor estén publicadas.
            </span>
          </div>
        )}

        <div className="h-px mt-4 bg-gradient-to-r from-champagne-gold/45 via-champagne-gold/15 to-transparent" />
      </div>

      {/* Editable Key-Value Rows */}
      <div className="divide-y divide-gray-100 dark:divide-white/[0.06] mt-1">
        {MONEY_FIELDS.map((field) => (
          <div
            key={field.key}
            className="py-3.5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <label
                htmlFor={`${serviceType.id}-${field.key}`}
                className="block text-[13.5px] font-semibold text-gray-900 dark:text-white"
              >
                {field.label}
              </label>
              <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
                {field.key === 'minimum_fare' && Number(toApiAmount(draft.minimum_fare)) === 0
                  ? `Hoy rige la general: ${money(defaultMinimum)}.`
                  : field.help}
              </p>
            </div>

            <div className="relative w-32 sm:w-36 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400 dark:text-gray-500 pointer-events-none">
                $
              </span>
              <input
                id={`${serviceType.id}-${field.key}`}
                inputMode="decimal"
                value={draft[field.key]}
                onChange={(event) => {
                  setDraft((prev) => ({ ...prev, [field.key]: event.target.value }));
                  if (feedback) setFeedback(null);
                }}
                className="w-full pl-7 pr-3 py-1.5 text-right text-sm font-bold tabular-nums rounded-xl border border-transparent hover:border-gray-200 dark:hover:border-white/10 focus:border-champagne-gold bg-transparent focus:bg-gray-50 dark:focus:bg-dark-card text-gray-900 dark:text-white focus:outline-none transition-colors"
              />
            </div>
          </div>
        ))}

        {/* Metros por ficha */}
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <label
              htmlFor={`${serviceType.id}-meters`}
              className="block text-[13.5px] font-semibold text-gray-900 dark:text-white"
            >
              Metros por ficha
            </label>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
              Cada cuántos metros se cobra una ficha.
            </p>
          </div>

          <div className="relative w-32 sm:w-36 shrink-0">
            <input
              id={`${serviceType.id}-meters`}
              type="number"
              min={10}
              max={10000}
              value={fractionMeters}
              onChange={(event) => {
                setFractionMeters(event.target.value);
                if (feedback) setFeedback(null);
              }}
              className="w-full pl-3 pr-8 py-1.5 text-right text-sm font-bold tabular-nums rounded-xl border border-transparent hover:border-gray-200 dark:hover:border-white/10 focus:border-champagne-gold bg-transparent focus:bg-gray-50 dark:focus:bg-dark-card text-gray-900 dark:text-white focus:outline-none transition-colors"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400 dark:text-gray-500 pointer-events-none">
              m
            </span>
          </div>
        </div>

        {/* Comisión Transfer Black */}
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <label
              htmlFor={`${serviceType.id}-platform_fee_percent`}
              className="block text-[13.5px] font-semibold text-gray-900 dark:text-white"
            >
              Comisión Transfer Black
            </label>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5">
              Porcentaje de cada viaje que queda para la empresa.
            </p>
          </div>

          <div className="relative w-32 sm:w-36 shrink-0">
            <input
              id={`${serviceType.id}-platform_fee_percent`}
              inputMode="decimal"
              value={draft.platform_fee_percent}
              onChange={(event) => {
                setDraft((prev) => ({ ...prev, platform_fee_percent: event.target.value }));
                if (feedback) setFeedback(null);
              }}
              className="w-full pl-3 pr-7 py-1.5 text-right text-sm font-bold tabular-nums rounded-xl border border-transparent hover:border-gray-200 dark:hover:border-white/10 focus:border-champagne-gold bg-transparent focus:bg-gray-50 dark:focus:bg-dark-card text-amber-700 dark:text-champagne-gold focus:outline-none transition-colors"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-amber-700 dark:text-champagne-gold pointer-events-none">
              %
            </span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="pt-4 mt-2 border-t border-gray-100 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-h-[1rem]">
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
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={reset}
            disabled={mutation.isPending || !hasChanges}
            className="px-4 py-2 rounded-full text-xs font-semibold border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-card text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={save}
            disabled={mutation.isPending || !hasChanges}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold bg-champagne-gold text-obsidian hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {mutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Guardar tarifas
          </button>
        </div>
      </div>
    </section>
  );
};

/** Clave que cambia al guardar: la tarjeta se vuelve a montar con los valores nuevos. */
const cardKey = (serviceType: ServiceTypePricing) =>
  `${serviceType.id}-${serviceType.is_active}-${serviceType.base_fare}-${serviceType.daytime_fraction_fare}-${serviceType.nighttime_fraction_fare}-${serviceType.minimum_fare}-${serviceType.distance_fraction_meters}-${serviceType.platform_fee_percent}`;

/** Configuración: tarifas por categoría y radio de búsqueda de choferes. */
export default function SettingsScreen() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pricing-settings'],
    queryFn: getPricingSettings,
  });

  const serviceTypes = data?.service_types ?? [];

  const showPricing = activeTab === 'general' || activeTab === 'pricing';
  const showFinance = activeTab === 'general' || activeTab === 'finance';
  const showDispatch = activeTab === 'general' || activeTab === 'dispatch';
  const showAppearance = activeTab === 'general' || activeTab === 'appearance';

  return (
    <div className="flex flex-col gap-5 w-full px-4 py-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
          Configuración
        </h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Administrá las tarifas vigentes, el radio de búsqueda de choferes y la apariencia del panel.
        </p>
      </div>

      {/* Pill Tabs */}
      <div>
        <nav
          aria-label="Secciones de configuración"
          className="tb-admin-pill inline-flex items-center p-1 rounded-full overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'general', label: 'General' },
              { id: 'pricing', label: 'Tarifas' },
              { id: 'finance', label: 'Finanzas y mora' },
              { id: 'dispatch', label: 'Búsqueda de choferes' },
              { id: 'appearance', label: 'Apariencia' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap',
                activeTab === tab.id
                  ? 'bg-obsidian dark:bg-white/10 text-white dark:text-champagne-gold font-semibold shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white',
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div
        className={clsx(
          'grid grid-cols-1 gap-5 items-start',
          activeTab === 'general' && 'lg:grid-cols-12',
        )}
      >
        {showPricing && (
          <div className={clsx('space-y-5', activeTab === 'general' ? 'lg:col-span-7' : 'max-w-2xl')}>
            {isLoading && (
              <div className="tb-admin-card rounded-2xl p-6">
                <p className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" /> Cargando tarifas...
                </p>
              </div>
            )}

            {isError && (
              <div className="bg-red-50 dark:bg-red-950/20 rounded-2xl border border-red-200 dark:border-red-900/40 p-5">
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="text-xs font-semibold text-red-600 dark:text-red-400 underline cursor-pointer"
                >
                  No pudimos cargar las tarifas. Reintentar
                </button>
              </div>
            )}

            {data?.fare_policy && <FarePolicyCards policy={data.fare_policy} />}

            {serviceTypes.map((serviceType) => (
              <ServiceTypeCard
                key={cardKey(serviceType)}
                serviceType={serviceType}
                defaultMinimum={data!.default_minimum_fare}
              />
            ))}
          </div>
        )}

        {(showDispatch || showFinance) && (
          <div className={clsx('space-y-5', activeTab === 'general' ? 'lg:col-span-5' : 'max-w-xl')}>
            {showFinance && <DebtControlCard />}
            {showDispatch && <DispatchRadiusCard />}
          </div>
        )}

        {showAppearance && (
          <div className={clsx(activeTab === 'general' ? 'lg:col-span-12' : 'max-w-4xl')}>
            <WorkspaceBackgroundCard />
          </div>
        )}
      </div>
    </div>
  );
}
