import React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Clock, Loader2, MapPin, X } from 'lucide-react';
import {
  TOLL_BOOTH_DIRECTION_LABELS,
  TOLL_BOOTH_DIRECTIONS,
  type CreateTollBoothPayload,
  type TollBooth,
  type TollBoothDirection,
} from '../../../core/tollBooths/interfaces/toll-booth.interface';

const normalizeAmountString = (raw: string): string => {
  const trimmed = raw.trim();
  if (trimmed.includes(',')) {
    return trimmed.replace(/\./g, '').replace(',', '.');
  }
  return trimmed;
};

const tollBoothFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Ingresá un nombre de al menos 2 caracteres.')
    .max(150, 'El nombre no puede superar los 150 caracteres.'),
  latitude: z.coerce
    .number({ message: 'Ingresá una latitud numérica válida.' })
    .min(-90, 'La latitud debe estar entre -90 y 90.')
    .max(90, 'La latitud debe estar entre -90 y 90.'),
  longitude: z.coerce
    .number({ message: 'Ingresá una longitud numérica válida.' })
    .min(-180, 'La longitud debe estar entre -180 y 180.')
    .max(180, 'La longitud debe estar entre -180 y 180.'),
  radius_meters: z.coerce
    .number({ message: 'Ingresá un radio en metros.' })
    .int('El radio debe ser un número entero.')
    .min(20, 'El radio mínimo es de 20 metros.')
    .max(1000, 'El radio máximo es de 1000 metros.'),
  direction: z.enum(TOLL_BOOTH_DIRECTIONS),
  tariff_ars: z
    .string()
    .trim()
    .min(1, 'Ingresá la tarifa en ARS.')
    .transform(normalizeAmountString)
    .refine(
      (val) => /^\d{1,10}(\.\d{1,2})?$/.test(val) && Number(val) >= 0,
      'Ingresá un monto válido >= 0 con hasta 2 decimales (ej. 1500.00).',
    ),
  is_active: z.boolean(),
});

type TollBoothFormInput = z.input<typeof tollBoothFormSchema>;
type TollBoothFormOutput = z.output<typeof tollBoothFormSchema>;

interface TollBoothFormModalProps {
  isOpen: boolean;
  editingBooth: TollBooth | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (payload: CreateTollBoothPayload) => void;
  onClose: () => void;
}

const formatUpdatedAt = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const TollBoothFormInner: React.FC<{
  editingBooth: TollBooth | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (payload: CreateTollBoothPayload) => void;
  onClose: () => void;
}> = ({ editingBooth, isSubmitting, errorMessage, onSubmit, onClose }) => {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<TollBoothFormInput, unknown, TollBoothFormOutput>({
    resolver: zodResolver(tollBoothFormSchema),
    defaultValues: editingBooth
      ? {
          name: editingBooth.name,
          latitude: editingBooth.latitude,
          longitude: editingBooth.longitude,
          radius_meters: editingBooth.radius_meters,
          direction: editingBooth.direction,
          tariff_ars: Number(editingBooth.tariff_ars).toFixed(2),
          is_active: editingBooth.is_active,
        }
      : {
          name: '',
          latitude: -31.4201,
          longitude: -64.1888,
          radius_meters: 120,
          direction: 'both',
          tariff_ars: '0.00',
          is_active: true,
        },
  });

  const watchedIsActive = useWatch({ control, name: 'is_active' });

  const handleFormSubmit = (values: TollBoothFormOutput) => {
    onSubmit({
      name: values.name,
      latitude: values.latitude,
      longitude: values.longitude,
      radius_meters: values.radius_meters,
      direction: values.direction as TollBoothDirection,
      tariff_ars: Number(values.tariff_ars).toFixed(2),
      is_active: values.is_active,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="toll-booth-modal-title"
    >
      <div className="tb-admin-card w-full max-w-lg rounded-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-200 dark:border-white/10">
          <div>
            <h2 id="toll-booth-modal-title" className="text-base font-bold text-gray-900 dark:text-white">
              {editingBooth ? 'Editar cabina de peaje' : 'Nueva cabina de peaje'}
            </h2>
            {editingBooth && (
              <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Última actualización de tarifa: {formatUpdatedAt(editingBooth.updated_at)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          id="toll-booth-form"
          onSubmit={handleSubmit(handleFormSubmit)}
          className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin"
        >
          {errorMessage && (
            <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Nombre */}
          <div>
            <label htmlFor="tb-name" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Nombre de la cabina *
            </label>
            <input
              id="tb-name"
              type="text"
              placeholder="Ej: Peaje Autopista Córdoba - Carlos Paz"
              {...register('name')}
              className="w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none"
            />
            {errors.name && <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{errors.name.message}</p>}
          </div>

          {/* Tarifa y Sentido */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tb-tariff" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Tarifa (ARS) *
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
                  $
                </span>
                <input
                  id="tb-tariff"
                  type="text"
                  inputMode="decimal"
                  placeholder="1500.00"
                  {...register('tariff_ars')}
                  className="w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 pl-7 pr-3 py-2 text-xs font-semibold tabular-nums text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                />
              </div>
              {errors.tariff_ars && (
                <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{errors.tariff_ars.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="tb-direction" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Sentido de cobro *
              </label>
              <select
                id="tb-direction"
                {...register('direction')}
                className="w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
              >
                {TOLL_BOOTH_DIRECTIONS.map((dir) => (
                  <option key={dir} value={dir}>
                    {TOLL_BOOTH_DIRECTION_LABELS[dir]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Coordenadas + Radio */}
          <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] p-3.5 space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-champagne-gold" />
              Geolocalización de la cabina
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="tb-lat" className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1">
                  Latitud *
                </label>
                <input
                  id="tb-lat"
                  type="number"
                  step="any"
                  {...register('latitude')}
                  className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs font-mono text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                />
                {errors.latitude && (
                  <p className="mt-1 text-[10.5px] text-red-600 dark:text-red-400">{errors.latitude.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="tb-lng" className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1">
                  Longitud *
                </label>
                <input
                  id="tb-lng"
                  type="number"
                  step="any"
                  {...register('longitude')}
                  className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs font-mono text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                />
                {errors.longitude && (
                  <p className="mt-1 text-[10.5px] text-red-600 dark:text-red-400">{errors.longitude.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="tb-radius" className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1">
                  Radio (m) *
                </label>
                <input
                  id="tb-radius"
                  type="number"
                  min={20}
                  max={1000}
                  step={1}
                  {...register('radius_meters')}
                  className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs font-mono text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                />
                {errors.radius_meters && (
                  <p className="mt-1 text-[10.5px] text-red-600 dark:text-red-400">{errors.radius_meters.message}</p>
                )}
              </div>
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Rango válido de radio: 20 a 1000 metros (recomendado: 120 m).
            </p>
          </div>

          {/* Activa */}
          <div className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-white/10 px-3.5 py-2.5">
            <div>
              <span className="block text-xs font-semibold text-gray-900 dark:text-white">Cabina activa</span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                {watchedIsActive
                  ? 'Se utiliza para cotizar peajes cuando Google no devuelve precio en ARS.'
                  : 'Pausada: no se aplicará en cotizaciones nuevas.'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(watchedIsActive)}
              aria-label="Cabina activa"
              onClick={() => setValue('is_active', !watchedIsActive, { shouldDirty: true })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                watchedIsActive ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-white/20'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  watchedIsActive ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </form>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.02]">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="tb-btn-rhodium rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="toll-booth-form"
            disabled={isSubmitting}
            className="tb-btn-electrum inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-50"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {editingBooth ? 'Guardar cambios' : 'Crear cabina'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const TollBoothFormModal: React.FC<TollBoothFormModalProps> = ({
  isOpen,
  editingBooth,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}) => {
  if (!isOpen) return null;
  return (
    <TollBoothFormInner
      key={editingBooth?.id ?? 'new-toll-booth'}
      editingBooth={editingBooth}
      isSubmitting={isSubmitting}
      errorMessage={errorMessage}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
};
