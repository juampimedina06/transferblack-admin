import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import {
  getFinanceSettings,
  updateFinanceSettings,
  type AdminFinanceSettings,
  type UpdateAdminFinanceSettingsPayload,
} from '../../core/settings/financeSettings.api';

const normalizeAmountString = (raw: string): string => {
  const trimmed = raw.trim();
  if (trimmed.includes(',')) {
    return trimmed.replace(/\./g, '').replace(',', '.');
  }
  return trimmed;
};

const formatArs = (value: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(value);

const financeSettingsFormSchema = z.object({
  driver_max_debt_amount: z
    .string()
    .trim()
    .min(1, 'Ingresá el límite máximo de deuda.')
    .transform(normalizeAmountString)
    .refine(
      (val) => /^\d+(\.\d{1,2})?$/.test(val) && Number(val) > 0,
      'Ingresá un monto positivo con hasta 2 decimales.',
    ),
  driver_debt_warning_percent: z.coerce
    .number({ message: 'Ingresá un porcentaje válido.' })
    .int('El porcentaje debe ser un número entero.')
    .min(1, 'Mínimo 1%.')
    .max(99, 'Máximo 99%.'),
  debt_auto_block_enabled: z.boolean(),
});

type FinanceSettingsFormInput = z.input<typeof financeSettingsFormSchema>;
type FinanceSettingsFormOutput = z.output<typeof financeSettingsFormSchema>;

const DebtControlForm: React.FC<{ settings: AdminFinanceSettings }> = ({ settings }) => {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FinanceSettingsFormInput, unknown, FinanceSettingsFormOutput>({
    resolver: zodResolver(financeSettingsFormSchema),
    defaultValues: {
      driver_max_debt_amount: Number(settings.driver_max_debt_amount).toFixed(2),
      driver_debt_warning_percent: settings.driver_debt_warning_percent,
      debt_auto_block_enabled: settings.debt_auto_block_enabled,
    },
  });

  const watchedMaxDebt = useWatch({ control, name: 'driver_max_debt_amount' });
  const watchedWarningPercent = useWatch({ control, name: 'driver_debt_warning_percent' });
  const watchedAutoBlock = useWatch({ control, name: 'debt_auto_block_enabled' });

  const parsedMaxDebt = Number(normalizeAmountString(String(watchedMaxDebt ?? '0')));
  const parsedPercent = Number(watchedWarningPercent ?? 0);
  const warningAmountPreview =
    Number.isFinite(parsedMaxDebt) &&
    parsedMaxDebt > 0 &&
    Number.isFinite(parsedPercent) &&
    parsedPercent >= 1 &&
    parsedPercent <= 99
      ? (parsedMaxDebt * parsedPercent) / 100
      : null;

  const mutation = useMutation({
    mutationFn: (payload: UpdateAdminFinanceSettingsPayload) => updateFinanceSettings(payload),
    onSuccess: (updated) => {
      setFeedback({
        type: 'ok',
        text: 'Política de mora actualizada. Ya rige para la evaluación automática de la flota.',
      });
      reset({
        driver_max_debt_amount: Number(updated.driver_max_debt_amount).toFixed(2),
        driver_debt_warning_percent: updated.driver_debt_warning_percent,
        debt_auto_block_enabled: updated.debt_auto_block_enabled,
      });
      void queryClient.invalidateQueries({ queryKey: ['finance-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['driver-wallet'] });
    },
    onError: (error) => {
      setFeedback({
        type: 'error',
        text: extractApiErrorMessage(error, 'No pudimos guardar la configuración de mora.'),
      });
    },
  });

  const onSubmit = (values: FinanceSettingsFormOutput) => {
    setFeedback(null);
    const formattedAmount = Number(values.driver_max_debt_amount).toFixed(2);
    const payload: UpdateAdminFinanceSettingsPayload = {};

    if (formattedAmount !== Number(settings.driver_max_debt_amount).toFixed(2)) {
      payload.driver_max_debt_amount = formattedAmount;
    }
    if (values.driver_debt_warning_percent !== settings.driver_debt_warning_percent) {
      payload.driver_debt_warning_percent = values.driver_debt_warning_percent;
    }
    if (values.debt_auto_block_enabled !== settings.debt_auto_block_enabled) {
      payload.debt_auto_block_enabled = values.debt_auto_block_enabled;
    }

    if (Object.keys(payload).length === 0) {
      setFeedback({ type: 'ok', text: 'No hay cambios pendientes para guardar.' });
      return;
    }

    mutation.mutate(payload);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="divide-y divide-gray-100 dark:divide-white/[0.06]">
        {/* Límite máximo de deuda */}
        <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <label
              htmlFor="finance-max-debt"
              className="block text-sm font-medium text-gray-900 dark:text-white"
            >
              Límite máximo de deuda (ARS)
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Tope acumulado de comisiones en efectivo antes de pausar la cuenta.
            </p>
            {errors.driver_max_debt_amount && (
              <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {errors.driver_max_debt_amount.message}
              </p>
            )}
          </div>
          <div className="relative w-full sm:w-40 shrink-0">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
              $
            </span>
            <input
              id="finance-max-debt"
              type="text"
              inputMode="decimal"
              {...register('driver_max_debt_amount')}
              className="w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 pl-7 pr-3 py-2 text-right text-sm font-semibold tabular-nums text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Porcentaje de alerta preventiva */}
        <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <label
              htmlFor="finance-warning-percent"
              className="block text-sm font-medium text-gray-900 dark:text-white"
            >
              Alerta preventiva (%)
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {warningAmountPreview !== null
                ? `Notifica al chofer al superar ${formatArs(warningAmountPreview)}.`
                : 'Porcentaje del tope a partir del cual se dispara la alerta.'}
            </p>
            {errors.driver_debt_warning_percent && (
              <p className="text-[11px] text-red-600 dark:text-red-400 mt-1">
                {errors.driver_debt_warning_percent.message}
              </p>
            )}
          </div>
          <div className="relative w-full sm:w-28 shrink-0">
            <input
              id="finance-warning-percent"
              type="number"
              min={1}
              max={99}
              step={1}
              {...register('driver_debt_warning_percent')}
              className="w-full rounded-xl border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 pl-3 pr-8 py-2 text-right text-sm font-semibold tabular-nums text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
              %
            </span>
          </div>
        </div>

        {/* Switch de bloqueo automático */}
        <div className="py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="block text-sm font-medium text-gray-900 dark:text-white">
              Bloqueo automático por mora
            </span>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {watchedAutoBlock
                ? 'Pausa automáticamente a los choferes que alcancen el 100% del tope.'
                : 'Desactivado: solo se muestran alertas visuales, sin pausar cuentas.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(watchedAutoBlock)}
            aria-label="Bloqueo automático por mora"
            onClick={() => setValue('debt_auto_block_enabled', !watchedAutoBlock, { shouldDirty: true })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              watchedAutoBlock ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-white/20'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                watchedAutoBlock ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
              : 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border-red-200 dark:border-red-500/30'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Actions */}
      <div className="pt-2 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            reset();
            setFeedback(null);
          }}
          disabled={!isDirty || mutation.isPending}
          className="tb-btn-rhodium rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-all"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!isDirty || mutation.isPending}
          className="tb-btn-electrum inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-45 disabled:cursor-not-allowed transition-all"
        >
          {mutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Guardar política de mora
        </button>
      </div>
    </form>
  );
};

export const DebtControlCard: React.FC = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance-settings'],
    queryFn: getFinanceSettings,
    staleTime: 30_000,
  });

  return (
    <section className="tb-admin-card rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-champagne-gold" />
            Control de Mora de Choferes
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Configurá el tope de deuda en efectivo, el umbral preventivo y el bloqueo automático.
          </p>
        </div>
      </div>

      <div className="h-px mt-4 mb-1 bg-gradient-to-r from-champagne-gold/45 via-champagne-gold/15 to-transparent" />

      {isLoading && (
        <div className="py-6 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" />
          <span>Cargando política de mora...</span>
        </div>
      )}

      {isError && (
        <div className="py-4 flex items-center justify-between gap-3 text-xs text-red-600 dark:text-red-400">
          <span>No pudimos cargar la configuración de mora.</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="font-semibold underline cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      )}

      {data && (
        <DebtControlForm
          key={`${data.driver_max_debt_amount}-${data.driver_debt_warning_percent}-${data.debt_auto_block_enabled}`}
          settings={data}
        />
      )}
    </section>
  );
};
