import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { useUIStore } from '../store/useUIStore';
import {
  BACKGROUND_INTENSITY_OPTIONS,
  WORKSPACE_BACKGROUND_PRESETS,
  compressBackgroundImageFile,
  type WorkspaceBackgroundPreset,
} from './workspaceBackgrounds';

const PresetPreview: React.FC<{ preset: WorkspaceBackgroundPreset }> = ({ preset }) => {
  if (preset.kind === 'image' && preset.imageUrl) {
    return (
      <img
        src={preset.imageUrl}
        alt={preset.label}
        loading="lazy"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    );
  }

  if (preset.id === 'aurora') {
    return (
      <div className="w-full h-full bg-[#0D0C12] relative overflow-hidden">
        <div
          className="absolute -top-6 left-2 w-24 h-24 rounded-full blur-xl"
          style={{
            background:
              'radial-gradient(circle, rgba(223, 190, 106, 0.55) 0%, rgba(223, 190, 106, 0) 70%)',
          }}
        />
        <div
          className="absolute -bottom-6 right-0 w-24 h-24 rounded-full blur-xl"
          style={{
            background:
              'radial-gradient(circle, rgba(99, 102, 241, 0.45) 0%, rgba(99, 102, 241, 0) 70%)',
          }}
        />
      </div>
    );
  }

  if (preset.id === 'grid') {
    return (
      <div
        className="w-full h-full bg-[#0D0C12] relative overflow-hidden"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(241,242,246,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(241,242,246,0.1) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      >
        <div
          className="absolute -top-6 left-1/2 -translate-x-1/2 w-28 h-16 rounded-full blur-lg"
          style={{
            background:
              'radial-gradient(circle, rgba(223, 190, 106, 0.35) 0%, rgba(223, 190, 106, 0) 70%)',
          }}
        />
      </div>
    );
  }

  return <div className="w-full h-full bg-gray-100 dark:bg-[#0A090C]" />;
};

export const WorkspaceBackgroundCard: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const backgroundPreset = useUIStore((state) => state.backgroundPreset);
  const customBackgroundDataUrl = useUIStore((state) => state.customBackgroundDataUrl);
  const backgroundIntensity = useUIStore((state) => state.backgroundIntensity);
  const backgroundBlur = useUIStore((state) => state.backgroundBlur);

  const setBackgroundPreset = useUIStore((state) => state.setBackgroundPreset);
  const setCustomBackground = useUIStore((state) => state.setCustomBackground);
  const clearCustomBackground = useUIStore((state) => state.clearCustomBackground);
  const setBackgroundIntensity = useUIStore((state) => state.setBackgroundIntensity);
  const setBackgroundBlur = useUIStore((state) => state.setBackgroundBlur);

  const isImageActive =
    backgroundPreset === 'custom' ||
    WORKSPACE_BACKGROUND_PRESETS.some(
      (item) => item.id === backgroundPreset && item.kind === 'image',
    );

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Elegí una imagen válida (.jpg, .png o .webp).');
      return;
    }

    setErrorMessage(null);
    setIsUploading(true);
    try {
      const compressedDataUrl = await compressBackgroundImageFile(file);
      const saved = setCustomBackground(compressedDataUrl);
      if (!saved) {
        setErrorMessage('La imagen es demasiado pesada para guardarla en el navegador. Probá con otra más liviana.');
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'No pudimos cargar la imagen seleccionada.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section className="tb-admin-card rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Fondo del panel
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Elegí un estilo predeterminado o subí tu propia imagen. Se guarda en este navegador y se aplica al instante.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-champagne-gold text-obsidian hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer"
            >
              {isUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5" />
              )}
              Subir imagen propia
            </button>
          </div>
        </div>

        <div className="h-px mt-4 bg-gradient-to-r from-champagne-gold/45 via-champagne-gold/15 to-transparent" />
      </div>

      {errorMessage && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400">{errorMessage}</p>
      )}

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {WORKSPACE_BACKGROUND_PRESETS.map((preset) => {
          const isSelected = backgroundPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setBackgroundPreset(preset.id)}
              className={clsx(
                'group text-left rounded-xl overflow-hidden border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold',
                isSelected
                  ? 'border-champagne-gold ring-1 ring-champagne-gold/40 bg-champagne-gold/5'
                  : 'border-gray-200/80 dark:border-white/[0.08] bg-gray-50/50 dark:bg-dark-card/60 hover:border-gray-300 dark:hover:border-white/20',
              )}
            >
              <div className="h-20 w-full relative overflow-hidden">
                <PresetPreview preset={preset} />
                {isSelected && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-champagne-gold text-obsidian flex items-center justify-center shadow-sm">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <div className="p-2.5">
                <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                  {preset.label}
                </p>
                <p className="text-[10.5px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                  {preset.description}
                </p>
              </div>
            </button>
          );
        })}

        {/* Custom Uploaded Image Tile */}
        {customBackgroundDataUrl && (
          <div
            className={clsx(
              'group relative rounded-xl overflow-hidden border transition-all',
              backgroundPreset === 'custom'
                ? 'border-champagne-gold ring-1 ring-champagne-gold/40 bg-champagne-gold/5'
                : 'border-gray-200/80 dark:border-white/[0.08] bg-gray-50/50 dark:bg-dark-card/60 hover:border-gray-300 dark:hover:border-white/20',
            )}
          >
            <button
              type="button"
              onClick={() => setBackgroundPreset('custom')}
              className="w-full text-left cursor-pointer"
            >
              <div className="h-20 w-full relative overflow-hidden">
                <img
                  src={customBackgroundDataUrl}
                  alt="Imagen personalizada"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {backgroundPreset === 'custom' && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-champagne-gold text-obsidian flex items-center justify-center shadow-sm">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <div className="p-2.5 pr-8">
                <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                  Imagen propia
                </p>
                <p className="text-[10.5px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                  Guardada en este equipo
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={clearCustomBackground}
              title="Quitar imagen personalizada"
              aria-label="Quitar imagen personalizada"
              className="absolute bottom-2.5 right-2 p-1 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Fine-tuning Controls */}
      {backgroundPreset !== 'none' && (
        <div className="pt-4 border-t border-gray-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Intensidad
            </span>
            <div className="tb-admin-pill inline-flex items-center p-1 rounded-full">
              {BACKGROUND_INTENSITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setBackgroundIntensity(opt.value)}
                  className={clsx(
                    'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
                    backgroundIntensity === opt.value
                      ? 'bg-obsidian dark:bg-white/10 text-white dark:text-champagne-gold font-semibold'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {isImageActive && (
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Desenfoque
              </span>
              <div className="tb-admin-pill inline-flex items-center p-1 rounded-full">
                <button
                  type="button"
                  onClick={() => setBackgroundBlur(true)}
                  className={clsx(
                    'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
                    backgroundBlur
                      ? 'bg-obsidian dark:bg-white/10 text-white dark:text-champagne-gold font-semibold'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white',
                  )}
                >
                  Suave
                </button>
                <button
                  type="button"
                  onClick={() => setBackgroundBlur(false)}
                  className={clsx(
                    'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
                    !backgroundBlur
                      ? 'bg-obsidian dark:bg-white/10 text-white dark:text-champagne-gold font-semibold'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white',
                  )}
                >
                  Nítido
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
