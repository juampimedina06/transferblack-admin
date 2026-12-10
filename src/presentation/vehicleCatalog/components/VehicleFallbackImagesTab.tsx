import React, { useRef, useState } from 'react';
import { Car, CheckCircle2, Eraser, Info, Loader2, Shield, Upload } from 'lucide-react';
import { Button, Card } from '../../components/common';
import { extractApiErrorMessage } from '../../../core/api/adminApi';
import { removeSolidBackgroundFromImageFile } from '../../../core/vehicleCatalog/utils/removeImageBackground';
import {
  VEHICLE_CATALOG_COLORS,
  VEHICLE_FALLBACK_CATEGORIES,
  appendCacheBuster,
  type UploadFallbackImageResponse,
  type VehicleColorSlug,
} from '../../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';

interface VehicleFallbackImagesTabProps {
  cdnBaseUrl: string | null;
  fallbackImages?: Record<string, string>;
  onUploadFallback: (params: {
    vehicleType: string;
    colorSlug: VehicleColorSlug;
    file: File;
    onProgress?: (percent: number) => void;
  }) => Promise<UploadFallbackImageResponse>;
}

const ACCEPTED_MIME_TYPES = new Set(['image/webp', 'image/png']);

export const VehicleFallbackImagesTab: React.FC<VehicleFallbackImagesTabProps> = ({
  cdnBaseUrl,
  fallbackImages,
  onUploadFallback,
}) => {
  const [selectedCategoryIdx, setSelectedCategoryIdx] = useState(0);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedUrls, setUploadedUrls] = useState<Record<string, string>>({});
  const [cacheBusters, setCacheBusters] = useState<Record<string, number>>({});
  const [missingImages, setMissingImages] = useState<Record<string, boolean>>({});
  const [slotErrors, setSlotErrors] = useState<Record<string, string | undefined>>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const selectedCategory = VEHICLE_FALLBACK_CATEGORIES[selectedCategoryIdx] ?? VEHICLE_FALLBACK_CATEGORIES[0];

  const getSlotKey = (typeSlug: string, colorSlug: VehicleColorSlug) =>
    `${typeSlug}:${colorSlug}`;

  const resolvePreviewUrl = (typeSlug: string, colorSlug: VehicleColorSlug): string | null => {
    const key = getSlotKey(typeSlug, colorSlug);
    if (missingImages[key]) return null;

    // 1) Recién subida en esta sesión (evita cache-buster si es presigned URL de S3)
    if (uploadedUrls[key]) {
      const uploaded = uploadedUrls[key];
      return uploaded.includes('X-Amz-Signature')
        ? uploaded
        : appendCacheBuster(uploaded, cacheBusters[key]);
    }

    // 2) URL presignada devuelta por el backend (nunca mutar query params)
    if (fallbackImages?.[key]) {
      return fallbackImages[key];
    }

    // 3) Fallback público por CDN si existe
    if (cdnBaseUrl) {
      const normalizedBase = cdnBaseUrl.replace(/\/+$/, '');
      const baseUrl = `${normalizedBase}/vehicles/fallback/${typeSlug}-${colorSlug}.webp`;
      return appendCacheBuster(baseUrl, cacheBusters[key]);
    }

    return null;
  };

  const handleFileChange = async (
    colorSlug: VehicleColorSlug,
    colorName: string,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const slotKey = getSlotKey(selectedCategory.slug, colorSlug);
    setSlotErrors((prev) => ({ ...prev, [slotKey]: undefined }));
    setSuccessMessage(null);

    if (!ACCEPTED_MIME_TYPES.has(file.type.toLowerCase())) {
      setSlotErrors((prev) => ({
        ...prev,
        [slotKey]: 'Solo se aceptan imágenes .webp o .png.',
      }));
      return;
    }

    setUploadingKey(slotKey);
    setUploadProgress(5);

    let fileToUpload = file;
    if (autoRemoveBg) {
      try {
        fileToUpload = await removeSolidBackgroundFromImageFile(file);
      } catch {
        fileToUpload = file;
      }
    }

    const tempUrl = URL.createObjectURL(fileToUpload);
    setUploadedUrls((prev) => ({ ...prev, [slotKey]: tempUrl }));
    setMissingImages((prev) => ({ ...prev, [slotKey]: false }));

    try {
      const result = await onUploadFallback({
        vehicleType: selectedCategory.type,
        colorSlug,
        file: fileToUpload,
        onProgress: (percent) => setUploadProgress(percent),
      });

      if (result.imageUrl) {
        setUploadedUrls((prev) => ({ ...prev, [slotKey]: result.imageUrl! }));
      }
      setCacheBusters((prev) => ({ ...prev, [slotKey]: Date.now() }));
      setMissingImages((prev) => ({ ...prev, [slotKey]: false }));
      setSuccessMessage(
        `Imagen fallback actualizada para ${selectedCategory.type} · ${colorName}.`,
      );
    } catch (error) {
      setSlotErrors((prev) => ({
        ...prev,
        [slotKey]: extractApiErrorMessage(error, 'Error al subir la imagen fallback.'),
      }));
      setUploadedUrls((prev) => {
        const next = { ...prev };
        delete next[slotKey];
        return next;
      });
    } finally {
      setUploadingKey(null);
      setUploadProgress(0);
      URL.revokeObjectURL(tempUrl);
    }
  };

  return (
    <div className="space-y-5">
      {/* Info banner */}
      <Card className="!p-4 border-champagne-gold/35 bg-amber-50/40 dark:bg-champagne-gold/[0.04]">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-champagne-gold/20 text-amber-700 dark:text-champagne-gold flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 dark:text-white">
              Imágenes de respaldo por categoría y color
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 leading-relaxed">
              Cuando un vehículo de conductor todavía no tiene render específico para su modelo/color,
              las apps muestran automáticamente el render de respaldo correspondiente a su categoría y color
              (<code className="font-mono text-[11px]">vehicles/fallback/{'{tipo}'}-{'{color}'}.webp</code>).
            </p>
          </div>
        </div>
      </Card>

      {successMessage && (
        <div className="px-4 py-3 rounded-xl text-xs font-medium border bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Category pills + hint */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {VEHICLE_FALLBACK_CATEGORIES.map((cat, idx) => {
            const active = idx === selectedCategoryIdx;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  setSelectedCategoryIdx(idx);
                  setSuccessMessage(null);
                }}
                className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian font-semibold shadow-sm'
                    : 'bg-white dark:bg-dark-surface text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-white/5'
                }`}
              >
                {cat.type}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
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
          <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
            <Info className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
            .webp o .png · 800×350 px
          </span>
        </div>
      </div>

      <p className="text-xs text-gray-500 dark:text-gray-400">
        Categoría seleccionada:{' '}
        <strong className="text-gray-900 dark:text-white">{selectedCategory.type}</strong> —{' '}
        {selectedCategory.description}
      </p>

      {/* 8 color cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {VEHICLE_CATALOG_COLORS.map((color) => {
          const slotKey = getSlotKey(selectedCategory.slug, color.slug);
          const previewUrl = resolvePreviewUrl(selectedCategory.slug, color.slug);
          const isUploadingThis = uploadingKey === slotKey;
          const slotError = slotErrors[slotKey];
          const isLightSwatch = color.slug === 'blanco' || color.slug === 'gris-plata';

          return (
            <div
              key={slotKey}
              className="rounded-xl border border-gray-200/90 dark:border-dark-border bg-white dark:bg-dark-surface p-3.5 flex flex-col gap-3 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-4 h-4 rounded-full shrink-0 ${
                      isLightSwatch
                        ? 'border border-gray-300 dark:border-gray-500'
                        : 'border border-white/20'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                  <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                    {color.name}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-gray-400 truncate">
                  {selectedCategory.slug}-{color.slug}
                </span>
              </div>

              <div className="relative aspect-[16/7] w-full rounded-lg bg-gradient-to-b from-[#1E1B27] via-[#121017] to-[#0A090C] border border-[#2E2B38] flex items-center justify-center overflow-hidden px-3 py-2">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={`Fallback ${selectedCategory.type} ${color.name}`}
                    onError={() =>
                      setMissingImages((prev) => ({ ...prev, [slotKey]: true }))
                    }
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center text-gray-500">
                    <Car className="w-6 h-6 opacity-50" />
                    <span className="text-[10px] mt-1">Sin fallback</span>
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

              <input
                ref={(el) => {
                  fileInputRefs.current[slotKey] = el;
                }}
                type="file"
                accept="image/webp,image/png,.webp,.png"
                onChange={(e) => void handleFileChange(color.slug, color.name, e)}
                className="hidden"
              />

              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                disabled={Boolean(uploadingKey)}
                leftIcon={<Upload className="w-3.5 h-3.5" />}
                onClick={() => fileInputRefs.current[slotKey]?.click()}
              >
                {previewUrl ? 'Reemplazar fallback' : 'Subir fallback'}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
