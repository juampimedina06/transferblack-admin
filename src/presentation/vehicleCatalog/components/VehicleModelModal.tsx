import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Eraser,
  ImagePlus,
  Info,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { Button, Input } from '../../components/common';
import { applyServerErrors, extractApiErrorMessage } from '../../../core/api/adminApi';
import { removeSolidBackgroundFromImageFile } from '../../../core/vehicleCatalog/utils/removeImageBackground';
import {
  VEHICLE_CATALOG_COLORS,
  VEHICLE_CATALOG_SEGMENTS,
  VEHICLE_CATALOG_TYPES,
  appendCacheBuster,
  type CreateVehicleCatalogPayload,
  type GenerateModelColorsResponse,
  type UpdateVehicleCatalogPayload,
  type UploadModelImageResponse,
  type VehicleCatalogModel,
  type VehicleImageSlotSlug,
} from '../../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';
import {
  formValuesToCreateVehiclePayload,
  formValuesToUpdateVehiclePayload,
  getDefaultVehicleCatalogFormValues,
  vehicleCatalogFormSchema,
  vehicleModelToFormValues,
  type VehicleCatalogFormValues,
} from '../schemas/vehicleCatalogForm.schema';

interface VehicleModelModalProps {
  isOpen: boolean;
  editingModel: VehicleCatalogModel | null;
  isSavingModel: boolean;
  onClose: () => void;
  onCreateModel: (payload: CreateVehicleCatalogPayload) => Promise<VehicleCatalogModel>;
  onUpdateModel: (
    id: string,
    payload: UpdateVehicleCatalogPayload,
  ) => Promise<VehicleCatalogModel>;
  onUploadImage: (params: {
    id: string;
    colorSlug: VehicleImageSlotSlug;
    file: File;
    onProgress?: (percent: number) => void;
  }) => Promise<UploadModelImageResponse>;
  onDeleteImage: (id: string, colorSlug: VehicleImageSlotSlug) => Promise<VehicleCatalogModel>;
  onGenerateColors: (params: {
    id: string;
    file: File;
    sourceColor?: string;
    overwriteExisting?: boolean;
    onProgress?: (percent: number) => void;
  }) => Promise<GenerateModelColorsResponse>;
}

const SERVER_MAPPED_FIELDS = [
  'brand',
  'model',
  'vehicleType',
  'defaultSeats',
  'segment',
  'popular',
  'isActive',
] as const;

const ACCEPTED_MIME_TYPES = new Set(['image/webp', 'image/png']);
const ACCEPTED_GENERATE_MIME_TYPES = new Set(['image/webp', 'image/png', 'image/jpeg']);

interface SlotDescriptor {
  slug: VehicleImageSlotSlug;
  name: string;
  hex?: string;
  isDefault?: boolean;
}

const IMAGE_SLOTS: SlotDescriptor[] = [
  { slug: 'default', name: 'Default (Principal)', isDefault: true },
  ...VEHICLE_CATALOG_COLORS.map((c) => ({
    slug: c.slug as VehicleImageSlotSlug,
    name: c.name,
    hex: c.hex,
  })),
];

export const VehicleModelModal: React.FC<VehicleModelModalProps> = ({
  isOpen,
  editingModel,
  isSavingModel,
  onClose,
  onCreateModel,
  onUpdateModel,
  onUploadImage,
  onDeleteImage,
  onGenerateColors,
}) => {
  const [activeModel, setActiveModel] = useState<VehicleCatalogModel | null>(editingModel);
  const [serverError, setServerError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [uploadingSlot, setUploadingSlot] = useState<VehicleImageSlotSlug | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [deletingSlot, setDeletingSlot] = useState<VehicleImageSlotSlug | null>(null);
  const [isGeneratingColors, setIsGeneratingColors] = useState(false);
  const [generateProgress, setGenerateProgress] = useState(0);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [slotErrors, setSlotErrors] = useState<Partial<Record<VehicleImageSlotSlug, string>>>({});
  const [cacheBusters, setCacheBusters] = useState<Partial<Record<VehicleImageSlotSlug, number>>>(
    {},
  );
  const [localPreviews, setLocalPreviews] = useState<Partial<Record<VehicleImageSlotSlug, string>>>(
    {},
  );

  const fileInputRefs = useRef<Partial<Record<VehicleImageSlotSlug, HTMLInputElement | null>>>({});
  const generateInputRef = useRef<HTMLInputElement | null>(null);

  const isEditing = Boolean(activeModel);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<VehicleCatalogFormValues>({
    resolver: zodResolver(vehicleCatalogFormSchema),
    defaultValues: getDefaultVehicleCatalogFormValues(),
  });

  useEffect(() => {
    if (!isOpen) return;
    setActiveModel(editingModel);
    setServerError(null);
    setSaveSuccess(null);
    setGenerateError(null);
    setSlotErrors({});
    setCacheBusters({});
    setLocalPreviews({});
    if (editingModel) {
      reset(vehicleModelToFormValues(editingModel));
    } else {
      reset(getDefaultVehicleCatalogFormValues());
    }
  }, [isOpen, editingModel, reset]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !isSavingModel &&
        !uploadingSlot &&
        !deletingSlot &&
        !isGeneratingColors
      ) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSavingModel, uploadingSlot, deletingSlot, isGeneratingColors, onClose]);

  if (!isOpen) return null;

  const isBusy =
    isSavingModel || Boolean(uploadingSlot) || Boolean(deletingSlot) || isGeneratingColors;

  const onSubmitModel = async (values: VehicleCatalogFormValues) => {
    setServerError(null);
    setSaveSuccess(null);
    try {
      if (activeModel) {
        const updated = await onUpdateModel(
          activeModel.id,
          formValuesToUpdateVehiclePayload(values),
        );
        setActiveModel(updated);
        setSaveSuccess('Datos del modelo actualizados correctamente.');
      } else {
        const created = await onCreateModel(formValuesToCreateVehiclePayload(values));
        setActiveModel(created);
        reset(vehicleModelToFormValues(created));
        setSaveSuccess('Modelo creado. Ahora ya podés subir sus fotos de estudio por color.');
      }
    } catch (error) {
      const msg = applyServerErrors(
        error,
        setError,
        SERVER_MAPPED_FIELDS,
        'No pudimos guardar el modelo. Revisá los campos e intentá nuevamente.',
      );
      if (msg) setServerError(msg);
    }
  };

  const handleSelectSlotFile = async (
    slot: VehicleImageSlotSlug,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeModel) return;

    setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));

    if (!ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: 'Solo se aceptan imágenes .webp o .png.',
      }));
      return;
    }

    setUploadingSlot(slot);
    setUploadProgress(5);

    let fileToUpload = file;
    if (autoRemoveBg) {
      try {
        fileToUpload = await removeSolidBackgroundFromImageFile(file);
      } catch {
        fileToUpload = file;
      }
    }

    const tempPreviewUrl = URL.createObjectURL(fileToUpload);
    setLocalPreviews((prev) => ({ ...prev, [slot]: tempPreviewUrl }));

    try {
      const result = await onUploadImage({
        id: activeModel.id,
        colorSlug: slot,
        file: fileToUpload,
        onProgress: (percent) => setUploadProgress(percent),
      });

      setActiveModel((prev) =>
        prev
          ? {
              ...prev,
              imagesByColor: result.imagesByColor,
              defaultImageUrl: result.defaultImageUrl,
            }
          : prev,
      );
      setCacheBusters((prev) => ({ ...prev, [slot]: Date.now() }));
    } catch (error) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: extractApiErrorMessage(error, 'Error al subir la imagen a S3.'),
      }));
    } finally {
      setUploadingSlot(null);
      setUploadProgress(0);
      URL.revokeObjectURL(tempPreviewUrl);
      setLocalPreviews((prev) => {
        const next = { ...prev };
        delete next[slot];
        return next;
      });
    }
  };

  const handleDeleteSlotImage = async (slot: VehicleImageSlotSlug, slotName: string) => {
    if (!activeModel) return;
    const confirmed = window.confirm(
      `¿Eliminar la imagen "${slotName}" de ${activeModel.brand} ${activeModel.model}? Se borrará de S3.`,
    );
    if (!confirmed) return;

    setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));
    setDeletingSlot(slot);
    try {
      const updated = await onDeleteImage(activeModel.id, slot);
      setActiveModel(updated);
    } catch (error) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: extractApiErrorMessage(error, 'No se pudo eliminar la imagen.'),
      }));
    } finally {
      setDeletingSlot(null);
    }
  };

  const handleGenerateColorsFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !activeModel) return;

    setGenerateError(null);
    setSaveSuccess(null);

    if (!ACCEPTED_GENERATE_MIME_TYPES.has(file.type.toLowerCase())) {
      setGenerateError('Solo se aceptan imágenes WebP, PNG o JPEG.');
      return;
    }

    setIsGeneratingColors(true);
    setGenerateProgress(5);

    try {
      const fileToUpload = autoRemoveBg
        ? await removeSolidBackgroundFromImageFile(file)
        : file;

      const result = await onGenerateColors({
        id: activeModel.id,
        file: fileToUpload,
        sourceColor: 'auto',
        overwriteExisting: true,
        onProgress: (percent) => setGenerateProgress(percent),
      });

      setActiveModel((prev) =>
        prev
          ? {
              ...prev,
              imagesByColor: result.imagesByColor,
              defaultImageUrl: result.defaultImageUrl,
            }
          : prev,
      );

      const now = Date.now();
      const nextBusters: Partial<Record<VehicleImageSlotSlug, number>> = { default: now };
      for (const colorSlug of result.generatedColors) {
        nextBusters[colorSlug] = now;
      }
      setCacheBusters((prev) => ({ ...prev, ...nextBusters }));
      setSaveSuccess(
        `Se generaron automáticamente ${result.generatedColors.length} colores a partir de la foto subida.`,
      );
    } catch (error) {
      setGenerateError(
        extractApiErrorMessage(error, 'No se pudieron generar los 8 colores desde la imagen.'),
      );
    } finally {
      setIsGeneratingColors(false);
      setGenerateProgress(0);
    }
  };

  const getSlotImageUrl = (slot: VehicleImageSlotSlug): string | null => {
    if (localPreviews[slot]) return localPreviews[slot] ?? null;
    if (!activeModel) return null;
    const rawUrl =
      slot === 'default'
        ? activeModel.defaultImageUrl
        : (activeModel.imagesByColor?.[slot] ?? null);
    return appendCacheBuster(rawUrl, cacheBusters[slot]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar modelo y fotos' : 'Nuevo modelo de vehículo'}
      onClick={() => !isBusy && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-white dark:bg-obsidian border border-gray-200 dark:border-charcoal shadow-2xl flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-charcoal flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-champagne-gold/15 border border-champagne-gold/35 text-champagne-gold flex items-center justify-center shrink-0">
              <Car className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900 dark:text-white truncate">
                {activeModel
                  ? `${activeModel.brand} ${activeModel.model}`
                  : 'Nuevo modelo de vehículo'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-ash truncate">
                {activeModel
                  ? 'Editá los datos del modelo y gestioná sus renders de estudio por color en S3.'
                  : 'Cargá un modelo habilitado en Argentina para luego subir sus fotos por color.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Cerrar modal"
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {serverError && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/35 text-xs font-medium text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {/* 1. Datos del modelo */}
          <form onSubmit={handleSubmit(onSubmitModel)} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
                1. Datos del modelo
              </h3>
              {activeModel && (
                <span className="text-[11px] font-mono text-gray-400">
                  slug: {activeModel.slug}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <Input
                label="Marca *"
                placeholder="Ej: Toyota"
                {...register('brand')}
                error={errors.brand?.message}
              />

              <Input
                label="Modelo *"
                placeholder="Ej: Corolla"
                {...register('model')}
                error={errors.model?.message}
              />

              <div>
                <label
                  htmlFor="vc-vehicle-type"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  Tipo de vehículo *
                </label>
                <select
                  id="vc-vehicle-type"
                  {...register('vehicleType')}
                  className="w-full px-3 py-2.5 rounded-lg text-sm bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-gray-900 dark:text-white focus:outline-none focus:border-champagne-gold"
                >
                  {VEHICLE_CATALOG_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {errors.vehicleType && (
                  <p className="text-xs text-red-500 mt-1">{errors.vehicleType.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="vc-segment"
                  className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                >
                  Segmento *
                </label>
                <select
                  id="vc-segment"
                  {...register('segment')}
                  className="w-full px-3 py-2.5 rounded-lg text-sm bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border text-gray-900 dark:text-white focus:outline-none focus:border-champagne-gold"
                >
                  {VEHICLE_CATALOG_SEGMENTS.map((seg) => (
                    <option key={seg.value} value={seg.value}>
                      {seg.label}
                    </option>
                  ))}
                </select>
                {errors.segment && (
                  <p className="text-xs text-red-500 mt-1">{errors.segment.message}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-5">
                <div className="w-36">
                  <Input
                    label="Plazas por defecto *"
                    type="number"
                    min={1}
                    max={30}
                    {...register('defaultSeats')}
                    error={errors.defaultSeats?.message}
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer select-none pt-5">
                  <input
                    type="checkbox"
                    {...register('popular')}
                    className="w-4 h-4 rounded accent-champagne-gold cursor-pointer"
                  />
                  Destacar como popular
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer select-none pt-5">
                  <input
                    type="checkbox"
                    {...register('isActive')}
                    className="w-4 h-4 rounded accent-champagne-gold cursor-pointer"
                  />
                  Activo en catálogo
                </label>
              </div>

              <Button type="submit" variant="primary" size="md" isLoading={isSavingModel}>
                {activeModel ? 'Guardar datos del modelo' : 'Crear modelo y continuar'}
              </Button>
            </div>
          </form>

          {/* 2. Grilla de fotos de estudio por color */}
          <div className="pt-5 border-t border-gray-100 dark:border-charcoal space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-champagne-gold" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
                  2. Imágenes de estudio por color (S3)
                </h3>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                {activeModel && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoRemoveBg}
                    onClick={() => setAutoRemoveBg((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                      autoRemoveBg
                        ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian border-obsidian dark:border-champagne-gold shadow-sm'
                        : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-300 border-gray-200 dark:border-dark-border hover:border-champagne-gold/50'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Quitar fondo al subir: {autoRemoveBg ? 'Sí' : 'No'}</span>
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  <Info className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
                  .webp o .png · 800×350 px (16:7)
                </span>
              </div>
            </div>

            {!activeModel ? (
              <div className="rounded-xl border border-dashed border-gray-300 dark:border-dark-border bg-gray-50/70 dark:bg-dark-card/50 p-6 text-center">
                <ImagePlus className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Primero guardá el modelo
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Apenas hagas clic en &quot;Crear modelo y continuar&quot;, se habilitará la carga masiva de fotos para los 8 colores y la imagen principal.
                </p>
              </div>
            ) : (
              <>
                {/* Generación automática de 8 colores desde 1 foto */}
                <div className="rounded-xl border border-champagne-gold/40 bg-amber-50/50 dark:bg-champagne-gold/[0.06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-champagne-gold/20 text-amber-700 dark:text-champagne-gold flex items-center justify-center shrink-0">
                      <Wand2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white">
                        Generar 8 colores automáticamente desde 1 foto
                      </p>
                      <p className="text-[11.5px] text-gray-600 dark:text-gray-300 mt-0.5 leading-relaxed">
                        Subí 1 imagen del auto en un color brillante (ej. azul eléctrico o rojo) y generamos automáticamente los 8 colores.
                      </p>
                      {isGeneratingColors && (
                        <div className="mt-2.5 space-y-1 max-w-xs">
                          <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-white/15 overflow-hidden">
                            <div
                              className="h-full bg-champagne-gold transition-all duration-200"
                              style={{ width: `${Math.max(10, generateProgress)}%` }}
                            />
                          </div>
                          <p className="text-[11px] font-semibold text-amber-800 dark:text-champagne-gold tabular-nums">
                            {generateProgress < 100
                              ? `Subiendo foto (${generateProgress}%)...`
                              : 'Procesando y generando los 8 colores en S3...'}
                          </p>
                        </div>
                      )}
                      {generateError && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1.5 font-medium">
                          {generateError}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <input
                      ref={generateInputRef}
                      type="file"
                      accept="image/webp,image/png,image/jpeg,.webp,.png,.jpg,.jpeg"
                      onChange={(e) => void handleGenerateColorsFile(e)}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      isLoading={isGeneratingColors}
                      disabled={Boolean(uploadingSlot) || Boolean(deletingSlot)}
                      leftIcon={<Wand2 className="w-3.5 h-3.5" />}
                      onClick={() => generateInputRef.current?.click()}
                    >
                      {isGeneratingColors ? 'Generando...' : 'Generar 8 colores desde 1 foto'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {IMAGE_SLOTS.map((slot) => {
                  const previewUrl = getSlotImageUrl(slot.slug);
                  const isUploadingThis = uploadingSlot === slot.slug;
                  const isDeletingThis = deletingSlot === slot.slug;
                  const slotError = slotErrors[slot.slug];
                  const isLightSwatch =
                    slot.slug === 'blanco' || slot.slug === 'gris-plata';

                  return (
                    <div
                      key={slot.slug}
                      className={`rounded-xl border p-3 flex flex-col gap-2.5 transition-colors ${
                        slot.isDefault
                          ? 'border-champagne-gold/50 bg-amber-50/30 dark:bg-champagne-gold/[0.04]'
                          : 'border-gray-200/90 dark:border-dark-border bg-white dark:bg-dark-surface'
                      }`}
                    >
                      {/* Slot title + swatch */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {slot.hex ? (
                            <span
                              className={`w-4 h-4 rounded-full shrink-0 ${
                                isLightSwatch
                                  ? 'border border-gray-300 dark:border-gray-500'
                                  : 'border border-white/20'
                              }`}
                              style={{ backgroundColor: slot.hex }}
                            />
                          ) : (
                            <span className="w-4 h-4 rounded-full bg-champagne-gold/25 border border-champagne-gold flex items-center justify-center shrink-0">
                              <Sparkles className="w-2.5 h-2.5 text-champagne-gold" />
                            </span>
                          )}
                          <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                            {slot.name}
                          </span>
                        </div>

                        <span
                          className={`text-[10.5px] font-semibold select-none ${
                            previewUrl
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-gray-400 dark:text-gray-500'
                          }`}
                        >
                          {previewUrl ? 'Cargada' : 'Vacía'}
                        </span>
                      </div>

                      {/* 16:7 Dark Studio Preview */}
                      <div className="relative aspect-[16/7] w-full rounded-lg bg-gradient-to-b from-[#1E1B27] via-[#121017] to-[#0A090C] border border-[#2E2B38] flex items-center justify-center overflow-hidden px-3 py-2">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt={`${activeModel.brand} ${activeModel.model} - ${slot.name}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="flex flex-col items-center text-gray-500">
                            <Car className="w-6 h-6 opacity-50" />
                            <span className="text-[10px] mt-1">Sin render</span>
                          </div>
                        )}

                        {isUploadingThis && (
                          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-1.5 px-4">
                            <Loader2 className="w-5 h-5 text-champagne-gold animate-spin" />
                            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                              <div
                                className="h-full bg-champagne-gold transition-all duration-150"
                                style={{ width: `${uploadProgress}%` }}
                              />
                            </div>
                            <span className="text-[10.5px] font-semibold text-white tabular-nums">
                              Subiendo {uploadProgress}%
                            </span>
                          </div>
                        )}
                      </div>

                      {slotError && (
                        <p className="text-[11px] text-red-600 dark:text-red-400 leading-snug">
                          {slotError}
                        </p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-1.5 mt-auto">
                        <input
                          ref={(el) => {
                            fileInputRefs.current[slot.slug] = el;
                          }}
                          type="file"
                          accept="image/webp,image/png,.webp,.png"
                          onChange={(e) => void handleSelectSlotFile(slot.slug, e)}
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          fullWidth
                          disabled={
                            Boolean(uploadingSlot) || Boolean(deletingSlot) || isGeneratingColors
                          }
                          leftIcon={<Upload className="w-3.5 h-3.5" />}
                          onClick={() => fileInputRefs.current[slot.slug]?.click()}
                        >
                          {previewUrl ? 'Reemplazar' : 'Subir'}
                        </Button>

                        {previewUrl && !localPreviews[slot.slug] && (
                          <button
                            type="button"
                            disabled={
                              Boolean(uploadingSlot) || Boolean(deletingSlot) || isGeneratingColors
                            }
                            onClick={() => void handleDeleteSlotImage(slot.slug, slot.name)}
                            title={`Eliminar imagen ${slot.name}`}
                            aria-label={`Eliminar imagen ${slot.name}`}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 border border-transparent hover:border-red-200 dark:hover:border-red-500/30 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
                          >
                            {isDeletingThis ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-gray-100 dark:border-charcoal bg-gray-50/60 dark:bg-dark-card/60 flex items-center justify-end shrink-0">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isBusy}>
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
};
