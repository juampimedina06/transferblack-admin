import React, { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  Circle,
  Clock,
  Loader2,
  Pentagon,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  DANGER_REPORT_CATEGORY_LABELS,
  RED_ZONE_POLICIES,
  RED_ZONE_POLICY_LABELS,
  RED_ZONE_SEVERITIES,
  RED_ZONE_SEVERITY_META,
  type CommunityDangerCluster,
  type CreateRedZonePayload,
  type LatLngPoint,
  type PromoteDangerReportPayload,
  type RedZone,
  type RedZonePolicy,
  type RedZoneSeverity,
  type RedZoneShapeType,
} from '../../../core/redZones/interfaces/red-zone.interface';

export type RedZoneEditorMode = 'create' | 'edit' | 'promote';

const HOURS = Array.from({ length: 24 }, (_, h) => h);

const redZoneFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Ingresá un nombre de al menos 2 caracteres.')
      .max(120, 'El nombre no puede superar los 120 caracteres.'),
    description: z.string().max(500, 'La descripción no puede superar los 500 caracteres.'),
    severity: z.enum(RED_ZONE_SEVERITIES),
    policy: z.enum(RED_ZONE_POLICIES),
    surchargeType: z.enum(['fixed', 'percentage']),
    surchargeValue: z.string(),
    hasTimeWindow: z.boolean(),
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(0).max(23),
    expiresAtLocal: z.string(),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.policy === 'surcharge') {
      const parsed = Number(data.surchargeValue);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['surchargeValue'],
          message: 'Ingresá un monto o porcentaje de recargo mayor a 0.',
        });
      }
      if (data.surchargeType === 'percentage' && parsed > 500) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['surchargeValue'],
          message: 'El porcentaje no puede superar 500%.',
        });
      }
    }
    if (data.hasTimeWindow && data.startHour === data.endHour) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endHour'],
        message: 'La hora de fin debe ser distinta a la de inicio.',
      });
    }
  });

type RedZoneFormValues = z.infer<typeof redZoneFormSchema>;

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface RedZoneEditorSubmitResult {
  mode: RedZoneEditorMode;
  zoneId?: string;
  promoteReportId?: string;
  shapeType: RedZoneShapeType;
  createPayload: CreateRedZonePayload;
  promotePayload?: PromoteDangerReportPayload;
}

interface RedZoneEditorDrawerProps {
  mode: RedZoneEditorMode;
  editingZone: RedZone | null;
  promotingCluster: CommunityDangerCluster | null;
  promotingReportId: string | null;
  shapeType: RedZoneShapeType;
  polygonCoords: LatLngPoint[];
  circleCenter: LatLngPoint | null;
  circleRadiusMeters: number;
  isSubmitting: boolean;
  errorMessage: string | null;
  onShapeTypeChange: (shape: RedZoneShapeType) => void;
  onSeverityChange: (severity: RedZoneSeverity) => void;
  onUndoVertex: () => void;
  onClearGeometry: () => void;
  onCircleRadiusChange: (radiusMeters: number) => void;
  onSubmit: (result: RedZoneEditorSubmitResult) => void;
  onRequestDelete?: (zone: RedZone) => void;
  onCancel: () => void;
}

export const RedZoneEditorDrawer: React.FC<RedZoneEditorDrawerProps> = ({
  mode,
  editingZone,
  promotingCluster,
  promotingReportId,
  shapeType,
  polygonCoords,
  circleCenter,
  circleRadiusMeters,
  isSubmitting,
  errorMessage,
  onShapeTypeChange,
  onSeverityChange,
  onUndoVertex,
  onClearGeometry,
  onCircleRadiusChange,
  onSubmit,
  onRequestDelete,
  onCancel,
}) => {
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<RedZoneFormValues>({
    resolver: zodResolver(redZoneFormSchema),
    defaultValues: {
      name: '',
      description: '',
      severity: 'high_risk',
      policy: 'warn_only',
      surchargeType: 'fixed',
      surchargeValue: '',
      hasTimeWindow: false,
      startHour: 22,
      endHour: 6,
      expiresAtLocal: '',
      isActive: true,
    },
  });

  // Reset form when switching target zone / cluster / mode
  useEffect(() => {
    if (mode === 'edit' && editingZone) {
      reset({
        name: editingZone.name,
        description: editingZone.description ?? '',
        severity: editingZone.severity,
        policy: editingZone.policy,
        surchargeType: editingZone.surchargeType ?? 'fixed',
        surchargeValue: editingZone.surchargeValue != null ? String(editingZone.surchargeValue) : '',
        hasTimeWindow: Boolean(editingZone.activeTimeWindow),
        startHour: editingZone.activeTimeWindow?.startHour ?? 22,
        endHour: editingZone.activeTimeWindow?.endHour ?? 6,
        expiresAtLocal: toDatetimeLocalValue(editingZone.expiresAt),
        isActive: editingZone.isActive,
      });
    } else if (mode === 'promote' && promotingCluster) {
      const catLabel = DANGER_REPORT_CATEGORY_LABELS[promotingCluster.dominantCategory];
      reset({
        name: `Zona ${catLabel}`,
        description: promotingCluster.latestComment ?? `Promovida desde ${promotingCluster.reportCount} reporte(s) comunitarios.`,
        severity: 'high_risk',
        policy: 'warn_only',
        surchargeType: 'fixed',
        surchargeValue: '',
        hasTimeWindow: false,
        startHour: 22,
        endHour: 6,
        expiresAtLocal: '',
        isActive: true,
      });
    } else {
      reset({
        name: '',
        description: '',
        severity: 'high_risk',
        policy: 'warn_only',
        surchargeType: 'fixed',
        surchargeValue: '',
        hasTimeWindow: false,
        startHour: 22,
        endHour: 6,
        expiresAtLocal: '',
        isActive: true,
      });
    }
  }, [mode, editingZone, promotingCluster, reset]);

  const watchedSeverity = useWatch({ control, name: 'severity' });
  const watchedPolicy = useWatch({ control, name: 'policy' });
  const watchedHasTimeWindow = useWatch({ control, name: 'hasTimeWindow' });
  const watchedIsActive = useWatch({ control, name: 'isActive' });

  useEffect(() => {
    onSeverityChange(watchedSeverity);
  }, [watchedSeverity, onSeverityChange]);

  const geometryValid =
    shapeType === 'polygon' ? polygonCoords.length >= 3 : circleCenter !== null && circleRadiusMeters >= 50;

  const handleFormSubmit = (values: RedZoneFormValues) => {
    if (!geometryValid) return;

    const expiresAtIso = values.expiresAtLocal ? new Date(values.expiresAtLocal).toISOString() : null;
    const activeTimeWindow = values.hasTimeWindow
      ? { startHour: values.startHour, endHour: values.endHour }
      : null;
    const isSurcharge = values.policy === 'surcharge';
    const surchargeType = isSurcharge ? values.surchargeType : null;
    const surchargeValue = isSurcharge ? Number(values.surchargeValue) : null;
    const description = values.description.trim() ? values.description.trim() : null;

    const createPayload: CreateRedZonePayload = {
      name: values.name.trim(),
      description,
      shapeType,
      polygonCoords: shapeType === 'polygon' ? polygonCoords : null,
      centerLat: shapeType === 'circle' ? (circleCenter?.lat ?? null) : null,
      centerLng: shapeType === 'circle' ? (circleCenter?.lng ?? null) : null,
      radiusMeters: shapeType === 'circle' ? circleRadiusMeters : null,
      severity: values.severity,
      policy: values.policy,
      surchargeType,
      surchargeValue,
      isActive: values.isActive,
      source: mode === 'promote' ? 'community_promoted' : editingZone?.source ?? 'admin',
      activeTimeWindow,
      expiresAt: expiresAtIso,
    };

    const promotePayload: PromoteDangerReportPayload | undefined =
      mode === 'promote'
        ? {
            name: values.name.trim(),
            description,
            severity: values.severity,
            policy: values.policy,
            radiusMeters: circleRadiusMeters,
            surchargeType,
            surchargeValue,
            activeTimeWindow,
            expiresAt: expiresAtIso,
          }
        : undefined;

    onSubmit({
      mode,
      zoneId: editingZone?.id,
      promoteReportId: promotingReportId ?? undefined,
      shapeType,
      createPayload,
      promotePayload,
    });
  };

  const title =
    mode === 'edit'
      ? 'Editar Zona Roja'
      : mode === 'promote'
        ? 'Promover a Zona Roja Oficial'
        : 'Nueva Zona Roja';

  return (
    <aside className="tb-admin-card w-full lg:w-[390px] xl:w-[430px] flex-shrink-0 rounded-xl flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            title="Volver al listado"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="font-bold text-sm text-gray-900 dark:text-white truncate">{title}</h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
              {mode === 'promote'
                ? 'Ajustá el radio o polígono directamente en el mapa'
                : 'Dibujá o editá los vértices sobre el mapa'}
            </p>
          </div>
        </div>
        {mode === 'edit' && editingZone && onRequestDelete && (
          <button
            type="button"
            onClick={() => onRequestDelete(editingZone)}
            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15 transition-colors"
            title="Eliminar Zona Roja"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Form body */}
      <form
        id="red-zone-editor-form"
        onSubmit={handleSubmit(handleFormSubmit)}
        className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin"
      >
        {errorMessage && (
          <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        {/* Shape type selector + geometry controls */}
        <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.03] p-3 space-y-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
            Geometría en el mapa
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onShapeTypeChange('polygon')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-all ${
                shapeType === 'polygon'
                  ? 'border-champagne-gold bg-champagne-gold/15 text-gray-900 dark:text-champagne-gold'
                  : 'border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10'
              }`}
            >
              <Pentagon className="w-3.5 h-3.5" />
              Polígono
            </button>
            <button
              type="button"
              onClick={() => onShapeTypeChange('circle')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-all ${
                shapeType === 'circle'
                  ? 'border-champagne-gold bg-champagne-gold/15 text-gray-900 dark:text-champagne-gold'
                  : 'border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10'
              }`}
            >
              <Circle className="w-3.5 h-3.5" />
              Radio (Círculo)
            </button>
          </div>

          {shapeType === 'polygon' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-300">
                  Vértices marcados:{' '}
                  <strong className={polygonCoords.length >= 3 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                    {polygonCoords.length}
                  </strong>
                  <span className="text-gray-400"> (mín. 3)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onUndoVertex}
                    disabled={polygonCoords.length === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-gray-200 dark:border-white/10 px-2 py-1 text-[11px] font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-40"
                  >
                    <Undo2 className="w-3 h-3" />
                    Deshacer
                  </button>
                  <button
                    type="button"
                    onClick={onClearGeometry}
                    disabled={polygonCoords.length === 0}
                    className="inline-flex items-center gap-1 rounded-md border border-gray-200 dark:border-white/10 px-2 py-1 text-[11px] font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-40"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Limpiar
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Hacé clic en el mapa para agregar vértices. Arrastrá los puntos del polígono para ajustar el perímetro.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-300">
                  {circleCenter
                    ? `Centro: ${circleCenter.lat.toFixed(4)}, ${circleCenter.lng.toFixed(4)}`
                    : 'Hacé clic en el mapa para ubicar el centro'}
                </span>
                {circleCenter && (
                  <button
                    type="button"
                    onClick={onClearGeometry}
                    className="text-[11px] text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white underline"
                  >
                    Limpiar
                  </button>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="rz-radius-slider" className="font-medium text-gray-700 dark:text-gray-300">
                    Radio (metros)
                  </label>
                  <span className="font-mono font-semibold text-gray-900 dark:text-champagne-gold">
                    {circleRadiusMeters >= 1000
                      ? `${(circleRadiusMeters / 1000).toFixed(2)} km`
                      : `${circleRadiusMeters} m`}
                  </span>
                </div>
                <input
                  id="rz-radius-slider"
                  type="range"
                  min={50}
                  max={5000}
                  step={50}
                  value={Math.min(5000, circleRadiusMeters)}
                  onChange={(e) => onCircleRadiusChange(Number(e.target.value))}
                  className="w-full accent-champagne-gold cursor-pointer"
                />
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={50}
                    max={20000}
                    step={50}
                    value={circleRadiusMeters}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) onCircleRadiusChange(Math.min(20000, Math.max(50, Math.round(v))));
                    }}
                    className="w-28 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                  />
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    50 m – 20.000 m (también podés arrastrar el borde en el mapa)
                  </span>
                </div>
              </div>
            </div>
          )}

          {!geometryValid && (
            <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
              {shapeType === 'polygon'
                ? 'Marcá al menos 3 vértices en el mapa para guardar.'
                : 'Hacé clic en el mapa para definir el centro del radio.'}
            </p>
          )}
        </div>

        {/* Name */}
        <div>
          <label htmlFor="rz-name" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Nombre de la zona *
          </label>
          <input
            id="rz-name"
            type="text"
            placeholder="Ej: Sector Terminal Norte"
            {...register('name')}
            className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none"
          />
          {errors.name && <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{errors.name.message}</p>}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="rz-description" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Descripción / motivo operativo
          </label>
          <textarea
            id="rz-description"
            rows={2}
            placeholder="Indicaciones para conductores y operadores..."
            {...register('description')}
            className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none resize-none"
          />
          {errors.description && (
            <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">{errors.description.message}</p>
          )}
        </div>

        {/* Severity */}
        <div>
          <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Severidad *</span>
          <div className="grid grid-cols-3 gap-2">
            {RED_ZONE_SEVERITIES.map((sev) => {
              const meta = RED_ZONE_SEVERITY_META[sev];
              const isSelected = watchedSeverity === sev;
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setValue('severity', sev, { shouldDirty: true })}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? 'border-champagne-gold bg-champagne-gold/15 text-gray-900 dark:text-white shadow-sm'
                      : 'border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/10'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                  <span className="truncate">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Policy */}
        <div>
          <label htmlFor="rz-policy" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Política operativa *
          </label>
          <select
            id="rz-policy"
            {...register('policy')}
            className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
          >
            {RED_ZONE_POLICIES.map((pol: RedZonePolicy) => (
              <option key={pol} value={pol}>
                {RED_ZONE_POLICY_LABELS[pol]}
              </option>
            ))}
          </select>
        </div>

        {/* Conditional surcharge fields */}
        {watchedPolicy === 'surcharge' && (
          <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-3 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
              Configuración de recargo
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="rz-surcharge-type" className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Tipo
                </label>
                <select
                  id="rz-surcharge-type"
                  {...register('surchargeType')}
                  className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                >
                  <option value="fixed">Monto fijo ($)</option>
                  <option value="percentage">Porcentaje (%)</option>
                </select>
              </div>
              <div>
                <label htmlFor="rz-surcharge-value" className="block text-[11px] font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Valor *
                </label>
                <input
                  id="rz-surcharge-value"
                  type="number"
                  step="any"
                  min={0.01}
                  placeholder="Ej: 1500 o 15"
                  {...register('surchargeValue')}
                  className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                />
              </div>
            </div>
            {errors.surchargeValue && (
              <p className="text-[11px] text-red-600 dark:text-red-400">{errors.surchargeValue.message}</p>
            )}
          </div>
        )}

        {/* Optional Time Window */}
        <div className="rounded-xl border border-gray-200 dark:border-white/10 p-3 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300">
              <Clock className="w-3.5 h-3.5 text-champagne-gold" />
              Franja horaria opcional
            </span>
            <input
              type="checkbox"
              {...register('hasTimeWindow')}
              className="h-4 w-4 rounded border-gray-300 text-champagne-gold focus:ring-champagne-gold"
            />
          </label>
          {watchedHasTimeWindow && (
            <div className="space-y-1.5 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="rz-start-hour" className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                    Desde
                  </label>
                  <select
                    id="rz-start-hour"
                    {...register('startHour', { valueAsNumber: true })}
                    className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rz-end-hour" className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                    Hasta
                  </label>
                  <select
                    id="rz-end-hour"
                    {...register('endHour', { valueAsNumber: true })}
                    className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Soporta franjas nocturnas (ej. 22:00 a 06:00).
              </p>
              {errors.endHour && <p className="text-[11px] text-red-600 dark:text-red-400">{errors.endHour.message}</p>}
            </div>
          )}
        </div>

        {/* Optional expiration */}
        <div>
          <label htmlFor="rz-expires-at" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
            Fecha de expiración (opcional)
          </label>
          <input
            id="rz-expires-at"
            type="datetime-local"
            {...register('expiresAtLocal')}
            className="w-full rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-neutral-900 px-3 py-2 text-xs text-gray-900 dark:text-white focus:border-champagne-gold focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
            Dejá vacío para que la zona permanezca vigente de forma indefinida.
          </p>
        </div>

        {/* Active toggle (for create/edit) */}
        {mode !== 'promote' && (
          <div className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-white/10 px-3 py-2.5">
            <div>
              <span className="block text-xs font-semibold text-gray-900 dark:text-white">Zona activa</span>
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                {watchedIsActive ? 'Aplicándose en despacho y alertas' : 'Guardada como inactiva (pausada)'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={watchedIsActive}
              onClick={() => setValue('isActive', !watchedIsActive, { shouldDirty: true })}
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
        )}
      </form>

      {/* Footer actions */}
      <div className="p-4 border-t border-gray-200 dark:border-white/10 flex items-center justify-end gap-2 bg-gray-50/50 dark:bg-white/[0.02]">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-lg border border-gray-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          form="red-zone-editor-form"
          disabled={isSubmitting || !geometryValid}
          className="inline-flex items-center gap-1.5 rounded-lg bg-champagne-gold px-4 py-2 text-xs font-bold text-neutral-950 shadow-sm hover:brightness-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5" />
              {mode === 'edit' ? 'Guardar cambios' : mode === 'promote' ? 'Promover a Oficial' : 'Crear Zona Roja'}
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
