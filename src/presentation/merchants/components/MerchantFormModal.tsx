import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, ImagePlus, Store, Trash2, X } from 'lucide-react';
import { Button, Input, Textarea } from '../../components/common';
import { applyServerErrors } from '../../../core/api/adminApi';
import type {
  CreateMerchantPayload,
  MerchantItem,
  UpdateMerchantPayload,
} from '../../../core/merchants/interfaces/merchant.interface';
import {
  MERCHANT_CATEGORY_PRESETS,
  formValuesToCreateMerchantPayload,
  formValuesToUpdateMerchantPayload,
  getDefaultMerchantFormValues,
  merchantFormSchema,
  merchantToFormValues,
  type MerchantFormValues,
} from '../schemas/merchantForm.schema';

interface MerchantFormModalProps {
  isOpen: boolean;
  editingMerchant: MerchantItem | null;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (payload: CreateMerchantPayload, logoFile: File | null) => Promise<void>;
  onUpdate: (id: string, payload: UpdateMerchantPayload, logoFile: File | null) => Promise<void>;
}

const SERVER_MAPPED_FIELDS = [
  'name',
  'slug',
  'category',
  'address',
  'description',
  'taxId',
  'contactEmail',
  'contactPhone',
] as const;

const ACCEPTED_LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const MerchantFormModal: React.FC<MerchantFormModalProps> = ({
  isOpen,
  editingMerchant,
  isSubmitting,
  onClose,
  onCreate,
  onUpdate,
}) => {
  const isEditing = Boolean(editingMerchant);
  const [serverError, setServerError] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = useForm<MerchantFormValues>({
    resolver: zodResolver(merchantFormSchema),
    defaultValues: getDefaultMerchantFormValues(),
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError(null);
    setLogoFile(null);
    setLogoError(null);
    if (editingMerchant) {
      reset(merchantToFormValues(editingMerchant));
      setLogoPreviewUrl(editingMerchant.logoUrl);
    } else {
      reset(getDefaultMerchantFormValues());
      setLogoPreviewUrl(null);
    }
  }, [isOpen, editingMerchant, reset]);

  useEffect(() => {
    if (!logoFile) return;
    const objectUrl = URL.createObjectURL(logoFile);
    setLogoPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const currentCategory = watch('category');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_LOGO_TYPES.includes(file.type)) {
      setLogoError('Solo se aceptan imágenes JPG, PNG o WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('El logo no puede superar los 2 MB.');
      return;
    }
    setLogoFile(file);
  };

  const handleClearSelectedLogo = () => {
    setLogoFile(null);
    setLogoPreviewUrl(editingMerchant?.logoUrl ?? null);
    setLogoError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onSubmit = async (values: MerchantFormValues) => {
    setServerError(null);
    try {
      if (editingMerchant) {
        await onUpdate(
          editingMerchant.id,
          formValuesToUpdateMerchantPayload(values),
          logoFile,
        );
      } else {
        await onCreate(formValuesToCreateMerchantPayload(values), logoFile);
      }
      onClose();
    } catch (error) {
      const msg = applyServerErrors(
        error,
        setError,
        SERVER_MAPPED_FIELDS,
        'No pudimos guardar el comercio. Revisá los campos e intentá nuevamente.',
      );
      if (msg) setServerError(msg);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar comercio' : 'Nuevo comercio'}
      onClick={() => !isSubmitting && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-white dark:bg-obsidian border border-gray-200 dark:border-charcoal shadow-2xl flex flex-col overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-charcoal flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-champagne-gold/15 border border-champagne-gold/35 text-champagne-gold flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900 dark:text-white truncate">
                {isEditing ? 'Editar comercio adherido' : 'Nuevo comercio adherido'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-ash truncate">
                Solo necesitás nombre y rubro para empezar; después podés crearle promociones.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar modal"
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {serverError && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/35 text-xs font-medium text-red-700 dark:text-red-300 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            {/* Logo uploader */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-xl bg-gray-50/80 dark:bg-dark-card border border-gray-200/80 dark:border-dark-border">
              <div className="w-16 h-16 rounded-2xl border border-gray-200 dark:border-dark-border bg-white dark:bg-obsidian flex items-center justify-center overflow-hidden shrink-0">
                {logoPreviewUrl ? (
                  <img
                    src={logoPreviewUrl}
                    alt="Vista previa de logo"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Store className="w-6 h-6 text-gray-400 dark:text-gray-500" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-gray-900 dark:text-white">
                  Logo del comercio (opcional)
                </p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Se muestra en la app de pasajeros y choferes. JPG, PNG o WebP hasta 2 MB.
                </p>
                <div className="flex items-center gap-2 mt-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<ImagePlus className="w-3.5 h-3.5" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {logoPreviewUrl ? 'Cambiar logo' : 'Subir logo'}
                  </Button>
                  {logoFile && (
                    <button
                      type="button"
                      onClick={handleClearSelectedLogo}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Quitar
                    </button>
                  )}
                </div>
                {logoError && <p className="text-xs text-red-500 mt-1.5">{logoError}</p>}
              </div>
            </div>

            {/* Datos principales */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Nombre del comercio *"
                placeholder="Ej: Cafetería Central"
                {...register('name')}
                error={errors.name?.message}
              />

              <Input
                label="Rubro / Categoría *"
                placeholder="Ej: Gastronomía"
                {...register('category')}
                error={errors.category?.message}
              />
            </div>

            {/* Rubros sugeridos */}
            <div>
              <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-2">
                Rubros rápidos:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MERCHANT_CATEGORY_PRESETS.map((cat) => {
                  const selected = currentCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setValue('category', cat, { shouldValidate: true })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian border-obsidian dark:border-champagne-gold font-semibold'
                          : 'bg-white dark:bg-dark-card text-gray-600 dark:text-gray-300 border-gray-200 dark:border-dark-border hover:border-champagne-gold/50'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <Input
              label="Dirección (opcional)"
              placeholder="Ej: Av. Colón 450, Córdoba"
              {...register('address')}
              error={errors.address?.message}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Email de contacto (opcional)"
                type="email"
                placeholder="contacto@comercio.com"
                {...register('contactEmail')}
                error={errors.contactEmail?.message}
              />

              <Input
                label="Teléfono / WhatsApp (opcional)"
                placeholder="+54 9 351 555-1234"
                {...register('contactPhone')}
                error={errors.contactPhone?.message}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="CUIT (opcional)"
                placeholder="30-71234567-8"
                {...register('taxId')}
                error={errors.taxId?.message}
              />

              <Input
                label="Identificador URL / Slug (opcional)"
                placeholder="Se genera automático si lo dejás vacío"
                {...register('slug')}
                error={errors.slug?.message}
              />
            </div>

            <Textarea
              label="Descripción breve (opcional)"
              rows={2}
              placeholder="Ej: Café de especialidad y pastelería artesanal en el centro..."
              {...register('description')}
              error={errors.description?.message}
            />

            <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                {...register('isActive')}
                className="w-4 h-4 rounded border-gray-300 dark:border-dark-border accent-champagne-gold"
              />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Comercio activo (visible en el catálogo y disponible para nuevas promociones)
              </span>
            </label>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-100 dark:border-charcoal bg-gray-50/60 dark:bg-dark-card/60 flex items-center justify-end gap-2.5 shrink-0">
            <Button type="button" variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {isEditing ? 'Guardar cambios' : 'Crear comercio'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
