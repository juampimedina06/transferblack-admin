export const VEHICLE_CATALOG_COLORS = [
  { slug: 'negro', name: 'Negro', hex: '#141414' },
  { slug: 'gris-oscuro', name: 'Gris Oscuro', hex: '#4B5563' },
  { slug: 'gris-plata', name: 'Gris Plata', hex: '#CBD5E1' },
  { slug: 'blanco', name: 'Blanco', hex: '#F8FAFC' },
  { slug: 'azul-marino', name: 'Azul Marino', hex: '#1E3A8A' },
  { slug: 'bordo', name: 'Bordó', hex: '#7F1D1D' },
  { slug: 'amarillo', name: 'Amarillo', hex: '#EAB308' },
  { slug: 'otro', name: 'Otro', hex: '#64748B' },
] as const;

export type VehicleColorSlug = (typeof VEHICLE_CATALOG_COLORS)[number]['slug'];
export type VehicleImageSlotSlug = VehicleColorSlug | 'default';

export const VEHICLE_CATALOG_TYPES = [
  'Sedán',
  'SUV',
  'Van',
  'Monovolumen',
  'Blindado',
] as const;

export type VehicleCatalogType = (typeof VEHICLE_CATALOG_TYPES)[number];

export const VEHICLE_FALLBACK_CATEGORIES: ReadonlyArray<{
  type: VehicleCatalogType;
  slug: string;
  description: string;
}> = [
  { type: 'Sedán', slug: 'sedan', description: 'Autos ejecutivos, sedanes y hatchbacks' },
  { type: 'SUV', slug: 'suv', description: 'Camionetas SUV y pickups urbanas' },
  { type: 'Van', slug: 'van', description: 'Vans grupales y minivans' },
  { type: 'Monovolumen', slug: 'monovolumen', description: 'Monovolúmenes ejecutivos y familiares' },
  { type: 'Blindado', slug: 'blindado', description: 'Vehículos blindados y seguridad' },
];

export const VEHICLE_CATALOG_SEGMENTS = [
  { value: 'sedan', label: 'Sedán' },
  { value: 'suv', label: 'SUV' },
  { value: 'premium', label: 'Premium' },
  { value: 'van', label: 'Van' },
] as const;

export type VehicleCatalogSegment = (typeof VEHICLE_CATALOG_SEGMENTS)[number]['value'];

export const SEGMENT_LABEL_MAP: Record<string, string> = {
  sedan: 'Sedán',
  suv: 'SUV',
  premium: 'Premium',
  van: 'Van',
};

export interface VehicleCatalogColor {
  slug: string;
  name: string;
  hex: string;
}

export interface VehicleCatalogModel {
  id: string;
  slug: string;
  brandSlug: string;
  brand: string;
  model: string;
  vehicleType: VehicleCatalogType | string;
  defaultSeats: number;
  segment: VehicleCatalogSegment | string;
  popular: boolean;
  isActive: boolean;
  imagesByColor: Record<string, string>;
  defaultImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminVehicleCatalogResponse {
  cdnBaseUrl: string | null;
  models: VehicleCatalogModel[];
  colors: VehicleCatalogColor[];
  fallbackImages?: Record<string, string>;
}

export interface ListAdminVehicleCatalogFilters {
  brand?: string;
  segment?: VehicleCatalogSegment;
  search?: string;
  isActive?: boolean;
}

export interface CreateVehicleCatalogPayload {
  brand: string;
  model: string;
  vehicleType: VehicleCatalogType;
  defaultSeats: number;
  segment: VehicleCatalogSegment;
  popular: boolean;
  isActive: boolean;
  slug?: string;
  brandSlug?: string;
}

export type UpdateVehicleCatalogPayload = Partial<CreateVehicleCatalogPayload>;

export interface UploadModelImageResponse {
  id: string;
  slug: string;
  colorSlug: VehicleImageSlotSlug;
  key: string;
  imageUrl: string | null;
  imagesByColor: Record<string, string>;
  defaultImageUrl: string | null;
}

export interface UploadFallbackImageResponse {
  vehicleTypeSlug: string;
  colorSlug: VehicleColorSlug;
  key: string;
  imageUrl: string | null;
}

export interface GenerateModelColorsResponse {
  id: string;
  slug: string;
  detectedHue: number;
  generatedColors: VehicleColorSlug[];
  imagesByColor: Record<string, string>;
  defaultImageUrl: string | null;
}

export function getPrimaryVehicleImageUrl(model: VehicleCatalogModel): string | null {
  if (model.defaultImageUrl) return model.defaultImageUrl;
  if (model.imagesByColor?.negro) return model.imagesByColor.negro;
  const firstColorUrl = Object.values(model.imagesByColor ?? {}).find((u) => Boolean(u));
  return firstColorUrl ?? null;
}

export function countUploadedColors(model: VehicleCatalogModel): number {
  const images = model.imagesByColor ?? {};
  return VEHICLE_CATALOG_COLORS.filter((c) => Boolean(images[c.slug])).length;
}

export function appendCacheBuster(url: string | null | undefined, version?: number): string | null {
  if (!url) return null;
  if (!version) return url;
  // Never append query params to AWS S3 presigned URLs or the signature becomes invalid.
  if (url.includes('X-Amz-Signature')) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}v=${version}`;
}
