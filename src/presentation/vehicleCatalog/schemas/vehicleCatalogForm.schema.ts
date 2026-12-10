import { z } from 'zod';
import {
  VEHICLE_CATALOG_TYPES,
  type CreateVehicleCatalogPayload,
  type UpdateVehicleCatalogPayload,
  type VehicleCatalogModel,
  type VehicleCatalogSegment,
  type VehicleCatalogType,
} from '../../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';

export const vehicleCatalogFormSchema = z.object({
  brand: z
    .string()
    .trim()
    .min(1, 'La marca es obligatoria')
    .max(100, 'Máximo 100 caracteres'),
  model: z
    .string()
    .trim()
    .min(1, 'El modelo es obligatorio')
    .max(100, 'Máximo 100 caracteres'),
  vehicleType: z.enum(VEHICLE_CATALOG_TYPES, {
    message: 'Seleccioná un tipo de vehículo válido',
  }),
  defaultSeats: z
    .string()
    .trim()
    .min(1, 'Indicá la cantidad de plazas')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 1 && n <= 30;
    }, 'Debe ser un número entero entre 1 y 30'),
  segment: z.enum(['sedan', 'suv', 'premium', 'van'], {
    message: 'Seleccioná un segmento válido',
  }),
  popular: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type VehicleCatalogFormValues = z.input<typeof vehicleCatalogFormSchema>;

export function getDefaultVehicleCatalogFormValues(): VehicleCatalogFormValues {
  return {
    brand: '',
    model: '',
    vehicleType: 'Sedán',
    defaultSeats: '4',
    segment: 'sedan',
    popular: false,
    isActive: true,
  };
}

export function vehicleModelToFormValues(item: VehicleCatalogModel): VehicleCatalogFormValues {
  const validType = (VEHICLE_CATALOG_TYPES as readonly string[]).includes(item.vehicleType)
    ? (item.vehicleType as VehicleCatalogType)
    : 'Sedán';
  const validSegment: VehicleCatalogSegment =
    item.segment === 'sedan' ||
    item.segment === 'suv' ||
    item.segment === 'premium' ||
    item.segment === 'van'
      ? item.segment
      : 'sedan';

  return {
    brand: item.brand,
    model: item.model,
    vehicleType: validType,
    defaultSeats: String(item.defaultSeats ?? 4),
    segment: validSegment,
    popular: Boolean(item.popular),
    isActive: Boolean(item.isActive),
  };
}

export function formValuesToCreateVehiclePayload(
  values: VehicleCatalogFormValues,
): CreateVehicleCatalogPayload {
  return {
    brand: values.brand.trim(),
    model: values.model.trim(),
    vehicleType: values.vehicleType,
    defaultSeats: Number(values.defaultSeats),
    segment: values.segment,
    popular: Boolean(values.popular),
    isActive: values.isActive ?? true,
  };
}

export function formValuesToUpdateVehiclePayload(
  values: VehicleCatalogFormValues,
): UpdateVehicleCatalogPayload {
  return formValuesToCreateVehiclePayload(values);
}
