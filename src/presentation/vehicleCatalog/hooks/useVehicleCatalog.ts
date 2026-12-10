import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminVehicleCatalogModel,
  deleteAdminVehicleModelImage,
  generateAdminVehicleModelColors,
  getAdminVehicleCatalog,
  updateAdminVehicleCatalogModel,
  uploadAdminVehicleFallbackImage,
  uploadAdminVehicleModelImage,
} from '../../../core/vehicleCatalog/actions/vehicleCatalog.actions';
import type {
  CreateVehicleCatalogPayload,
  ListAdminVehicleCatalogFilters,
  UpdateVehicleCatalogPayload,
  VehicleColorSlug,
  VehicleImageSlotSlug,
} from '../../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';

export const VEHICLE_CATALOG_QUERY_KEY = 'admin-vehicle-catalog';

export const useVehicleCatalog = (filters: ListAdminVehicleCatalogFilters = {}) => {
  return useQuery({
    queryKey: [VEHICLE_CATALOG_QUERY_KEY, filters],
    queryFn: () => getAdminVehicleCatalog(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
};

export const useVehicleCatalogBrands = () => {
  return useQuery({
    queryKey: [VEHICLE_CATALOG_QUERY_KEY, 'all-for-brands'],
    queryFn: () => getAdminVehicleCatalog({}),
    staleTime: 60_000,
    select: (res) => {
      const brands = Array.from(new Set(res.models.map((m) => m.brand))).sort((a, b) =>
        a.localeCompare(b, 'es'),
      );
      return {
        brands,
        cdnBaseUrl: res.cdnBaseUrl,
        totalModels: res.models.length,
      };
    },
  });
};

export const useVehicleCatalogMutations = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: [VEHICLE_CATALOG_QUERY_KEY] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreateVehicleCatalogPayload) => createAdminVehicleCatalogModel(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateVehicleCatalogPayload }) =>
      updateAdminVehicleCatalogModel(id, payload),
    onSuccess: invalidate,
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateAdminVehicleCatalogModel(id, { isActive }),
    onSuccess: invalidate,
  });

  const uploadImageMutation = useMutation({
    mutationFn: (params: {
      id: string;
      colorSlug: VehicleImageSlotSlug;
      file: File;
      onProgress?: (percent: number) => void;
    }) => uploadAdminVehicleModelImage(params),
    onSuccess: invalidate,
  });

  const deleteImageMutation = useMutation({
    mutationFn: ({ id, colorSlug }: { id: string; colorSlug: VehicleImageSlotSlug }) =>
      deleteAdminVehicleModelImage(id, colorSlug),
    onSuccess: invalidate,
  });

  const uploadFallbackImageMutation = useMutation({
    mutationFn: (params: {
      vehicleType: string;
      colorSlug: VehicleColorSlug;
      file: File;
      onProgress?: (percent: number) => void;
    }) => uploadAdminVehicleFallbackImage(params),
  });

  const generateModelColorsMutation = useMutation({
    mutationFn: (params: {
      id: string;
      file: File;
      sourceColor?: string;
      overwriteExisting?: boolean;
      onProgress?: (percent: number) => void;
    }) => generateAdminVehicleModelColors(params),
    onSuccess: invalidate,
  });

  return {
    createMutation,
    updateMutation,
    toggleActiveMutation,
    uploadImageMutation,
    deleteImageMutation,
    uploadFallbackImageMutation,
    generateModelColorsMutation,
  };
};
