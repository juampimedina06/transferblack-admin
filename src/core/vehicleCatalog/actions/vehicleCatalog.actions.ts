import { adminApi } from '../../api/adminApi';
import type {
  AdminVehicleCatalogResponse,
  CreateVehicleCatalogPayload,
  GenerateModelColorsResponse,
  ListAdminVehicleCatalogFilters,
  UpdateVehicleCatalogPayload,
  UploadFallbackImageResponse,
  UploadModelImageResponse,
  VehicleCatalogModel,
  VehicleColorSlug,
  VehicleImageSlotSlug,
} from '../interfaces/vehicleCatalog.interface';

export const getAdminVehicleCatalog = async (
  filters: ListAdminVehicleCatalogFilters = {},
): Promise<AdminVehicleCatalogResponse> => {
  const params: Record<string, string> = {};
  if (filters.brand?.trim()) params.brand = filters.brand.trim();
  if (filters.segment) params.segment = filters.segment;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.isActive !== undefined) params.isActive = String(filters.isActive);

  const { data } = await adminApi.get<{ data: AdminVehicleCatalogResponse }>(
    '/admin/vehicles/catalog',
    { params },
  );
  return data.data;
};

export const createAdminVehicleCatalogModel = async (
  payload: CreateVehicleCatalogPayload,
): Promise<VehicleCatalogModel> => {
  const { data } = await adminApi.post<{ data: VehicleCatalogModel }>(
    '/admin/vehicles/catalog',
    payload,
  );
  return data.data;
};

export const updateAdminVehicleCatalogModel = async (
  id: string,
  payload: UpdateVehicleCatalogPayload,
): Promise<VehicleCatalogModel> => {
  const { data } = await adminApi.patch<{ data: VehicleCatalogModel }>(
    `/admin/vehicles/catalog/${id}`,
    payload,
  );
  return data.data;
};

export const uploadAdminVehicleModelImage = async (params: {
  id: string;
  colorSlug: VehicleImageSlotSlug;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<UploadModelImageResponse> => {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('colorSlug', params.colorSlug);

  const { data } = await adminApi.post<{ data: UploadModelImageResponse }>(
    `/admin/vehicles/catalog/${params.id}/images`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (!params.onProgress) return;
        const total = evt.total ?? params.file.size;
        if (total > 0) {
          params.onProgress(Math.min(100, Math.round((evt.loaded * 100) / total)));
        }
      },
    },
  );
  return data.data;
};

export const deleteAdminVehicleModelImage = async (
  id: string,
  colorSlug: VehicleImageSlotSlug,
): Promise<VehicleCatalogModel> => {
  const { data } = await adminApi.delete<{ data: VehicleCatalogModel }>(
    `/admin/vehicles/catalog/${id}/images/${colorSlug}`,
  );
  return data.data;
};

export const uploadAdminVehicleFallbackImage = async (params: {
  vehicleType: string;
  colorSlug: VehicleColorSlug;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<UploadFallbackImageResponse> => {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('vehicleType', params.vehicleType);
  formData.append('colorSlug', params.colorSlug);

  const { data } = await adminApi.post<{ data: UploadFallbackImageResponse }>(
    '/admin/vehicles/catalog/fallback-images',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (!params.onProgress) return;
        const total = evt.total ?? params.file.size;
        if (total > 0) {
          params.onProgress(Math.min(100, Math.round((evt.loaded * 100) / total)));
        }
      },
    },
  );
  return data.data;
};

export const generateAdminVehicleModelColors = async (params: {
  id: string;
  file: File;
  sourceColor?: string;
  overwriteExisting?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<GenerateModelColorsResponse> => {
  const formData = new FormData();
  formData.append('file', params.file);
  formData.append('sourceColor', params.sourceColor ?? 'auto');
  formData.append('overwriteExisting', String(params.overwriteExisting ?? true));

  const { data } = await adminApi.post<{ data: GenerateModelColorsResponse }>(
    `/admin/vehicles/catalog/${params.id}/images/generate-colors`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
      onUploadProgress: (evt) => {
        if (!params.onProgress) return;
        const total = evt.total ?? params.file.size;
        if (total > 0) {
          params.onProgress(Math.min(100, Math.round((evt.loaded * 100) / total)));
        }
      },
    },
  );
  return data.data;
};
