import React from 'react';
import {
  VEHICLE_CATALOG_COLORS,
  countUploadedColors,
  type VehicleCatalogModel,
} from '../../../core/vehicleCatalog/interfaces/vehicleCatalog.interface';

interface VehicleColorCoverageDotsProps {
  model: VehicleCatalogModel;
}

export const VehicleColorCoverageDots: React.FC<VehicleColorCoverageDotsProps> = ({ model }) => {
  const images = model.imagesByColor ?? {};
  const uploadedCount = countUploadedColors(model);
  const totalColors = VEHICLE_CATALOG_COLORS.length;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-1" aria-label={`${uploadedCount} de ${totalColors} colores con imagen`}>
          {VEHICLE_CATALOG_COLORS.map((color) => {
            const hasImage = Boolean(images[color.slug]);
            const isLightSwatch = color.slug === 'blanco' || color.slug === 'gris-plata';
            return (
              <span
                key={color.slug}
                title={`${color.name}: ${hasImage ? 'imagen cargada' : 'sin imagen'}`}
                className={`relative inline-flex items-center justify-center w-4 h-4 rounded-full transition-opacity ${
                  hasImage
                    ? 'ring-2 ring-emerald-500/80 dark:ring-emerald-400/80 ring-offset-1 ring-offset-white dark:ring-offset-dark-surface'
                    : 'opacity-30 border border-dashed border-gray-400 dark:border-gray-500'
                }`}
              >
                <span
                  className={`w-3 h-3 rounded-full ${
                    isLightSwatch ? 'border border-gray-300 dark:border-gray-600' : ''
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              </span>
            );
          })}
        </div>
        <span
          className={`text-[11px] font-semibold tabular-nums ml-1 ${
            uploadedCount === totalColors
              ? 'text-emerald-700 dark:text-emerald-400'
              : uploadedCount > 0
                ? 'text-gray-700 dark:text-gray-300'
                : 'text-gray-400 dark:text-gray-500'
          }`}
        >
          {uploadedCount}/{totalColors}
        </span>
      </div>
      <span className="text-[10.5px] text-gray-500 dark:text-gray-400">
        {model.defaultImageUrl ? 'Default cargado' : 'Sin imagen default'}
      </span>
    </div>
  );
};
