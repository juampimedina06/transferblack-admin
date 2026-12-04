import React, { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  CalendarClock,
  Car,
  DollarSign,
  Percent,
  SlidersHorizontal,
  Tag,
  User,
  Users,
  X,
} from 'lucide-react';
import { Button, Input, Textarea } from '../../components/common';
import { applyServerErrors } from '../../../core/api/adminApi';
import type {
  CreatePromotionPayload,
  MerchantOption,
  PromotionItem,
  UpdatePromotionPayload,
} from '../../../core/promotions/interfaces/promotion.interface';
import {
  TTL_PRESETS_MINUTES,
  WEEKDAY_OPTIONS,
  WINDOW_DAY_PRESETS,
  formValuesToCreatePayload,
  formValuesToUpdatePayload,
  getDefaultPromotionFormValues,
  promotionFormSchema,
  promotionToFormValues,
  type PromotionFormValues,
} from '../schemas/promotionForm.schema';
import { PromotionPassengerPreview } from './PromotionPassengerPreview';

interface PromotionFormModalProps {
  isOpen: boolean;
  editingPromotion: PromotionItem | null;
  initialMerchantId?: string;
  merchants: MerchantOption[];
  isLoadingMerchants: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (payload: CreatePromotionPayload) => Promise<unknown>;
  onUpdate: (id: string, payload: UpdatePromotionPayload) => Promise<unknown>;
}

const SERVER_MAPPED_FIELDS = [
  'merchantId',
  'title',
  'description',
  'discountType',
  'targetAudience',
  'discountValue',
  'maxDiscountAmount',
  'validFrom',
  'validUntil',
  'voucherTtlMinutes',
  'maxTotalEmissions',
  'maxPerUser',
  'terms',
] as const;

export const PromotionFormModal: React.FC<PromotionFormModalProps> = ({
  isOpen,
  editingPromotion,
  initialMerchantId,
  merchants,
  isLoadingMerchants,
  isSubmitting,
  onClose,
  onCreate,
  onUpdate,
}) => {
  const isEditing = Boolean(editingPromotion);
  const [serverError, setServerError] = useState<string | null>(null);

  const defaultMerchantId = initialMerchantId || merchants[0]?.id || '';

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<PromotionFormValues>({
    resolver: zodResolver(promotionFormSchema),
    defaultValues: getDefaultPromotionFormValues(defaultMerchantId),
  });

  const watchedValues = useWatch({ control }) as PromotionFormValues;

  useEffect(() => {
    if (!isOpen) return;
    setServerError(null);
    if (editingPromotion) {
      reset(promotionToFormValues(editingPromotion));
    } else {
      reset(getDefaultPromotionFormValues(defaultMerchantId));
    }
    // Intentionally omit `defaultMerchantId` so background merchant refetches
    // never wipe out in-progress form edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingPromotion, reset]);

  const currentMerchantId = watchedValues?.merchantId;
  useEffect(() => {
    if (isOpen && !editingPromotion && !currentMerchantId && defaultMerchantId) {
      setValue('merchantId', defaultMerchantId, { shouldValidate: false });
    }
  }, [isOpen, editingPromotion, currentMerchantId, defaultMerchantId, setValue]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const discountType = watchedValues?.discountType ?? 'PERCENTAGE';

  // Limpia maxDiscountAmount cuando cambia a FIXED_AMOUNT para cumplir validacion de backend
  const handleSelectDiscountType = (nextType: 'PERCENTAGE' | 'FIXED_AMOUNT') => {
    setValue('discountType', nextType, { shouldValidate: true });
    if (nextType === 'FIXED_AMOUNT') {
      setValue('maxDiscountAmount', '', { shouldValidate: false });
    }
  };

  const toggleWeekday = (dayValue: number) => {
    const current = watchedValues.daysOfWeek ?? [];
    const next = current.includes(dayValue)
      ? current.filter((d) => d !== dayValue)
      : [...current, dayValue];
    setValue('daysOfWeek', next, { shouldValidate: true });
  };

  const selectedMerchant = useMemo(
    () => merchants.find((m) => m.id === watchedValues.merchantId),
    [merchants, watchedValues.merchantId],
  );

  if (!isOpen) return null;

  const onSubmit = async (values: PromotionFormValues) => {
    setServerError(null);
    try {
      if (editingPromotion) {
        await onUpdate(editingPromotion.id, formValuesToUpdatePayload(values));
      } else {
        await onCreate(formValuesToCreatePayload(values));
      }
      onClose();
    } catch (error) {
      const msg = applyServerErrors(
        error,
        setError,
        SERVER_MAPPED_FIELDS,
        'No pudimos guardar la promoción. Revisá los campos e intentá nuevamente.',
      );
      if (msg) setServerError(msg);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar promoción' : 'Nueva promoción'}
      onClick={() => !isSubmitting && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[92vh] rounded-2xl bg-white dark:bg-obsidian border border-gray-200 dark:border-charcoal shadow-2xl flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-charcoal flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-champagne-gold/15 border border-champagne-gold/35 text-champagne-gold flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900 dark:text-white truncate">
                {isEditing ? 'Editar promoción' : 'Crear nueva promoción'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-ash truncate">
                Configurá el beneficio, vigencia, topes y reglas de elegibilidad para los pasajeros.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar formulario"
            className="p-2 rounded-lg text-gray-400 hover:text-gray-800 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: 2 Columns (Form + Live Passenger Preview) */}
        <form
          id="promotion-admin-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-gray-200 dark:divide-charcoal"
        >
          {/* Left Column: Form Fields */}
          <div className="lg:col-span-7 xl:col-span-8 p-6 space-y-6">
            {serverError && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/35 text-xs font-medium text-red-700 dark:text-red-300 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            {/* 1. Comercio y Datos Principales */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
                1. Comercio y beneficio
              </h3>

              <div>
                <label
                  htmlFor="promo-merchant"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  Comercio asociado *
                </label>
                <select
                  id="promo-merchant"
                  {...register('merchantId')}
                  disabled={isEditing || isLoadingMerchants}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-champagne-gold/40 focus:border-champagne-gold disabled:opacity-60"
                >
                  <option value="">
                    {isLoadingMerchants ? 'Cargando comercios...' : 'Seleccioná un comercio'}
                  </option>
                  {merchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name}
                      {merchant.category ? ` · ${merchant.category}` : ''}
                      {!merchant.isActive ? ' (Inactivo)' : ''}
                    </option>
                  ))}
                </select>
                {errors.merchantId && (
                  <p className="text-xs text-red-500 mt-1">{errors.merchantId.message}</p>
                )}
                {isEditing && (
                  <p className="text-[11px] text-gray-400 mt-1">
                    El comercio no se puede modificar una vez creada la promoción.
                  </p>
                )}
              </div>

              <Input
                label="Título visible en la app *"
                placeholder="Ej: 20% OFF en Cafetería Gourmet"
                {...register('title')}
                error={errors.title?.message}
              />

              <div>
                <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Audiencia destino *
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'PASSENGER', label: 'Solo Pasajeros', Icon: User },
                      { value: 'DRIVER', label: 'Solo Choferes', Icon: Car },
                      { value: 'BOTH', label: 'Ambos', Icon: Users },
                    ] as const
                  ).map(({ value, label, Icon }) => {
                    const selected = (watchedValues.targetAudience ?? 'PASSENGER') === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setValue('targetAudience', value, { shouldValidate: true })}
                        className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian border-obsidian dark:border-champagne-gold shadow-sm'
                            : 'bg-white dark:bg-dark-card text-gray-700 dark:text-gray-300 border-gray-200 dark:border-dark-border hover:border-champagne-gold/50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.targetAudience && (
                  <p className="text-xs text-red-500 mt-1">{errors.targetAudience.message}</p>
                )}
              </div>

              <Textarea
                label="Descripción del beneficio"
                rows={2}
                placeholder="Explicá en qué productos aplica o cómo presentar el voucher QR en el local..."
                {...register('description')}
                error={errors.description?.message}
              />
            </div>

            {/* 2. Tipo de Descuento y Tope Máximo Dinámico */}
            <div className="space-y-4 pt-5 border-t border-gray-100 dark:border-charcoal">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
                2. Tipo de descuento
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSelectDiscountType('PERCENTAGE')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    discountType === 'PERCENTAGE'
                      ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian border-obsidian dark:border-champagne-gold shadow-sm'
                      : 'bg-white dark:bg-dark-card text-gray-700 dark:text-gray-300 border-gray-200 dark:border-dark-border hover:border-champagne-gold/50'
                  }`}
                >
                  <Percent className="w-4 h-4" />
                  Porcentaje (%) con tope
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDiscountType('FIXED_AMOUNT')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    discountType === 'FIXED_AMOUNT'
                      ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian border-obsidian dark:border-champagne-gold shadow-sm'
                      : 'bg-white dark:bg-dark-card text-gray-700 dark:text-gray-300 border-gray-200 dark:border-dark-border hover:border-champagne-gold/50'
                  }`}
                >
                  <DollarSign className="w-4 h-4" />
                  Monto fijo ($ ARS)
                </button>
              </div>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  discountType === 'PERCENTAGE' ? 'sm:grid-cols-2' : ''
                }`}
              >
                <Input
                  label={
                    discountType === 'PERCENTAGE'
                      ? 'Porcentaje de descuento (1–100) *'
                      : 'Monto fijo de descuento ($ ARS) *'
                  }
                  type="text"
                  inputMode="decimal"
                  placeholder={discountType === 'PERCENTAGE' ? 'Ej: 20' : 'Ej: 3000'}
                  {...register('discountValue')}
                  error={errors.discountValue?.message}
                />

                {discountType === 'PERCENTAGE' && (
                  <Input
                    label="Tope máximo de descuento ($ ARS, opcional)"
                    type="text"
                    inputMode="decimal"
                    placeholder="Ej: 5000 (vacío = sin tope)"
                    {...register('maxDiscountAmount')}
                    error={errors.maxDiscountAmount?.message}
                  />
                )}
              </div>
            </div>

            {/* 3. Vigencia y Límites de Uso */}
            <div className="space-y-4 pt-5 border-t border-gray-100 dark:border-charcoal">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-champagne-gold" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
                  3. Vigencia y límites de uso
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Vigente desde *"
                  type="datetime-local"
                  {...register('validFrom')}
                  error={errors.validFrom?.message}
                />
                <Input
                  label="Vigente hasta *"
                  type="datetime-local"
                  {...register('validUntil')}
                  error={errors.validUntil?.message}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Input
                    label="Vigencia del voucher (min) *"
                    type="number"
                    min={1}
                    max={525600}
                    {...register('voucherTtlMinutes')}
                    error={errors.voucherTtlMinutes?.message}
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {TTL_PRESETS_MINUTES.map((preset) => (
                      <button
                        key={preset.minutes}
                        type="button"
                        onClick={() =>
                          setValue('voucherTtlMinutes', String(preset.minutes), {
                            shouldValidate: true,
                          })
                        }
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
                          watchedValues.voucherTtlMinutes === String(preset.minutes)
                            ? 'bg-champagne-gold text-obsidian'
                            : 'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/15'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Input
                  label="Stock total (opcional)"
                  type="number"
                  min={1}
                  placeholder="Ilimitado"
                  {...register('maxTotalEmissions')}
                  error={errors.maxTotalEmissions?.message}
                />

                <Input
                  label="Límite por usuario (opcional)"
                  type="number"
                  min={1}
                  placeholder="Ej: 1"
                  {...register('maxPerUser')}
                  error={errors.maxPerUser?.message}
                />
              </div>
            </div>

            {/* 4. Constructor Simple de Reglas de Activación */}
            <div className="space-y-4 pt-5 border-t border-gray-100 dark:border-charcoal">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-champagne-gold" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
                    4. Reglas de elegibilidad / activación
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setValue('requireRecentTrips', false);
                      setValue('firstTripOnly', false);
                      setValue('requireMinFare', false);
                      setValue('restrictDaysOfWeek', false);
                      setValue('restrictTimeWindow', false);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    Sin requisitos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setValue('requireRecentTrips', true);
                      setValue('recentTripsCount', '3');
                      setValue('recentTripsWindowDays', '30');
                      setValue('firstTripOnly', false);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-champagne-gold/15 text-amber-800 dark:text-champagne-gold hover:bg-champagne-gold/25 transition-colors cursor-pointer"
                  >
                    Fidelización (3 viajes / 30d)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setValue('requireRecentTrips', false);
                      setValue('firstTripOnly', true);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors cursor-pointer"
                  >
                    Bienvenida (1er viaje)
                  </button>
                </div>
              </div>

              {/* Regla A: Viajes completados en los ultimos 15 / 30 / N dias */}
              <div className="rounded-xl border border-gray-200 dark:border-dark-border p-4 space-y-3 bg-gray-50/50 dark:bg-white/[0.02]">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-gray-900 dark:text-white block">
                      Exigir viajes completados recientes
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-ash">
                      Premiá a pasajeros frecuentes exigiendo al menos N viajes en los últimos 15 o 30 días.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    {...register('requireRecentTrips')}
                    className="h-4 w-4 accent-champagne-gold cursor-pointer shrink-0"
                  />
                </label>

                {watchedValues.requireRecentTrips && (
                  <div className="pt-2 border-t border-gray-200/80 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Mínimo de viajes completados"
                      type="number"
                      min={1}
                      {...register('recentTripsCount')}
                      error={errors.recentTripsCount?.message}
                    />
                    <div>
                      <Input
                        label="Ventana de tiempo (días)"
                        type="number"
                        min={1}
                        max={365}
                        {...register('recentTripsWindowDays')}
                        error={errors.recentTripsWindowDays?.message}
                      />
                      <div className="flex gap-1.5 mt-1.5">
                        {WINDOW_DAY_PRESETS.map((days) => (
                          <button
                            key={days}
                            type="button"
                            onClick={() =>
                              setValue('recentTripsWindowDays', String(days), {
                                shouldValidate: true,
                              })
                            }
                            className={`px-2.5 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                              watchedValues.recentTripsWindowDays === String(days)
                                ? 'bg-champagne-gold text-obsidian'
                                : 'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300'
                            }`}
                          >
                            {days} días
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Regla B: Solo primer viaje + Tarifa mínima */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="rounded-xl border border-gray-200 dark:border-dark-border p-3.5 flex items-start justify-between gap-3 bg-gray-50/50 dark:bg-white/[0.02] cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-gray-900 dark:text-white block">
                      Solo primer viaje
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-ash">
                      Activable únicamente para nuevos pasajeros.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    {...register('firstTripOnly')}
                    className="h-4 w-4 accent-champagne-gold cursor-pointer mt-0.5 shrink-0"
                  />
                </label>

                <div className="rounded-xl border border-gray-200 dark:border-dark-border p-3.5 bg-gray-50/50 dark:bg-white/[0.02] space-y-2.5">
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div>
                      <span className="text-xs font-bold text-gray-900 dark:text-white block">
                        Tarifa mínima del viaje
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-ash">
                        Requiere un importe mínimo en ARS.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      {...register('requireMinFare')}
                      className="h-4 w-4 accent-champagne-gold cursor-pointer mt-0.5 shrink-0"
                    />
                  </label>
                  {watchedValues.requireMinFare && (
                    <Input
                      type="number"
                      min={1}
                      placeholder="Ej: 4000"
                      aria-label="Tarifa mínima en ARS"
                      {...register('minFareAmount')}
                      error={errors.minFareAmount?.message}
                    />
                  )}
                </div>
              </div>

              {/* Regla C: Días y Franja horaria */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-gray-200 dark:border-dark-border p-3.5 bg-gray-50/50 dark:bg-white/[0.02] space-y-2.5">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      Restringir días de la semana
                    </span>
                    <input
                      type="checkbox"
                      {...register('restrictDaysOfWeek')}
                      className="h-4 w-4 accent-champagne-gold cursor-pointer"
                    />
                  </label>
                  {watchedValues.restrictDaysOfWeek && (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {WEEKDAY_OPTIONS.map((day) => {
                          const active = (watchedValues.daysOfWeek ?? []).includes(day.value);
                          return (
                            <button
                              key={day.value}
                              type="button"
                              onClick={() => toggleWeekday(day.value)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian'
                                  : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-dark-border'
                              }`}
                            >
                              {day.short}
                            </button>
                          );
                        })}
                      </div>
                      {errors.daysOfWeek && (
                        <p className="text-xs text-red-500">{errors.daysOfWeek.message}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-dark-border p-3.5 bg-gray-50/50 dark:bg-white/[0.02] space-y-2.5">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      Restringir franja horaria
                    </span>
                    <input
                      type="checkbox"
                      {...register('restrictTimeWindow')}
                      className="h-4 w-4 accent-champagne-gold cursor-pointer"
                    />
                  </label>
                  {watchedValues.restrictTimeWindow && (
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Desde"
                        type="time"
                        {...register('timeStart')}
                        error={errors.timeStart?.message}
                      />
                      <Input
                        label="Hasta"
                        type="time"
                        {...register('timeEnd')}
                        error={errors.timeEnd?.message}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Términos + Estado Inicial */}
              <Textarea
                label="Términos y condiciones específicos (opcional)"
                rows={2}
                placeholder="Ej: No acumulable con otras promociones. Válido presentando el QR en caja."
                {...register('terms')}
                error={errors.terms?.message}
              />

              <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('isActive')}
                  className="h-4 w-4 accent-champagne-gold cursor-pointer"
                />
                <span>Publicar promoción como activa</span>
              </label>
            </div>
          </div>

          {/* Right Column: Live Passenger Benefit Preview */}
          <div className="lg:col-span-5 xl:col-span-4 p-6 bg-gray-50/80 dark:bg-[#0D0D11]">
            <div className="lg:sticky lg:top-6">
              <PromotionPassengerPreview values={watchedValues} merchant={selectedMerchant} />
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-charcoal bg-white dark:bg-obsidian flex items-center justify-end gap-2.5 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="promotion-admin-form"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
          >
            {isEditing ? 'Guardar cambios' : 'Crear promoción'}
          </Button>
        </div>
      </div>
    </div>
  );
};
