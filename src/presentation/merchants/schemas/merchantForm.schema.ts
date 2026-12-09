import { z } from 'zod';
import type {
  CreateMerchantPayload,
  MerchantItem,
  UpdateMerchantPayload,
} from '../../../core/merchants/interfaces/merchant.interface';

export const MERCHANT_CATEGORY_PRESETS = [
  'Gastronomía',
  'Cafetería',
  'Combustible',
  'Lavadero',
  'Taller / Gomería',
  'Farmacia',
  'Indumentaria',
  'Entretenimiento',
  'Servicios',
] as const;

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const merchantFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(150, 'Máximo 150 caracteres'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(100, 'Máximo 100 caracteres')
    .refine(
      (val) => val === '' || SLUG_REGEX.test(val),
      'Usá solo letras minúsculas, números y guiones (ej: cafeteria-central)',
    )
    .optional()
    .default(''),
  category: z
    .string()
    .trim()
    .min(2, 'Indicá el rubro o categoría del comercio')
    .max(80, 'Máximo 80 caracteres'),
  address: z.string().trim().max(255, 'Máximo 255 caracteres').optional().default(''),
  description: z.string().trim().max(2000, 'Máximo 2000 caracteres').optional().default(''),
  taxId: z.string().trim().max(40, 'Máximo 40 caracteres').optional().default(''),
  contactEmail: z
    .string()
    .trim()
    .max(150, 'Máximo 150 caracteres')
    .refine(
      (val) => val === '' || z.string().email().safeParse(val).success,
      'Ingresá un email válido',
    )
    .optional()
    .default(''),
  contactPhone: z.string().trim().max(40, 'Máximo 40 caracteres').optional().default(''),
  isActive: z.boolean().default(true),
});

export type MerchantFormValues = z.input<typeof merchantFormSchema>;

export function getDefaultMerchantFormValues(): MerchantFormValues {
  return {
    name: '',
    slug: '',
    category: 'Gastronomía',
    address: '',
    description: '',
    taxId: '',
    contactEmail: '',
    contactPhone: '',
    isActive: true,
  };
}

export function merchantToFormValues(merchant: MerchantItem): MerchantFormValues {
  return {
    name: merchant.name,
    slug: merchant.slug,
    category: merchant.category ?? '',
    address: merchant.address ?? '',
    description: merchant.description ?? '',
    taxId: merchant.taxId ?? '',
    contactEmail: merchant.contactEmail ?? '',
    contactPhone: merchant.contactPhone ?? '',
    isActive: merchant.isActive,
  };
}

export function formValuesToCreateMerchantPayload(
  values: MerchantFormValues,
): CreateMerchantPayload {
  const payload: CreateMerchantPayload = {
    name: values.name.trim(),
    category: values.category.trim(),
    address: values.address?.trim() ? values.address.trim() : null,
    description: values.description?.trim() ? values.description.trim() : null,
    taxId: values.taxId?.trim() ? values.taxId.trim() : null,
    contactEmail: values.contactEmail?.trim() ? values.contactEmail.trim() : null,
    contactPhone: values.contactPhone?.trim() ? values.contactPhone.trim() : null,
    isActive: values.isActive ?? true,
  };

  if (values.slug?.trim()) {
    payload.slug = values.slug.trim().toLowerCase();
  }

  return payload;
}

export function formValuesToUpdateMerchantPayload(
  values: MerchantFormValues,
): UpdateMerchantPayload {
  return formValuesToCreateMerchantPayload(values);
}
