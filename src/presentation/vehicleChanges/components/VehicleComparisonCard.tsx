import React from 'react';
import { ArrowRight, Car, Palette, Users } from 'lucide-react';
import type { VehicleChangeVehicleSummary } from '../../../core/vehicleChanges/interfaces/vehicle-change.interface';

interface VehicleComparisonCardProps {
  currentVehicle: VehicleChangeVehicleSummary | null;
  requestedVehicle: VehicleChangeVehicleSummary;
}

function formatDiff(currentVal: string | number | null | undefined, nextVal: string | number | null | undefined): boolean {
  if (currentVal == null || nextVal == null) return false;
  return String(currentVal).trim().toLowerCase() !== String(nextVal).trim().toLowerCase();
}

interface SpecRowProps {
  label: string;
  value: string | number | null | undefined;
  highlight?: boolean;
  mono?: boolean;
}

const SpecRow: React.FC<SpecRowProps> = ({ label, value, highlight = false, mono = false }) => (
  <div className="flex items-center justify-between gap-3 py-1.5 border-b border-gray-100 dark:border-white/[0.06] last:border-b-0">
    <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">{label}</span>
    <span
      className={`text-xs font-semibold text-right truncate ${
        mono ? 'font-mono tracking-wider' : ''
      } ${
        highlight
          ? 'text-amber-700 dark:text-champagne-gold'
          : 'text-gray-900 dark:text-platinum'
      }`}
    >
      {value != null && String(value).trim() !== '' ? value : '—'}
    </span>
  </div>
);

const VehiclePhotoFrame: React.FC<{ vehicle: VehicleChangeVehicleSummary; badgeLabel: string; isNew?: boolean }> = ({
  vehicle,
  badgeLabel,
  isNew = false,
}) => (
  <div className="relative aspect-[16/7] w-full overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 flex items-center justify-center">
    {vehicle.imageUrl ? (
      <img
        src={vehicle.imageUrl}
        alt={`${vehicle.brand} ${vehicle.model}`}
        loading="lazy"
        className="h-full w-full object-contain p-3"
      />
    ) : (
      <div className="flex flex-col items-center justify-center gap-1.5 text-gray-500">
        <Car className="w-8 h-8 opacity-50" />
        <span className="text-[11px]">Sin render en catálogo</span>
      </div>
    )}

    <span
      className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md ${
        isNew
          ? 'bg-champagne-gold/20 text-champagne-gold border border-champagne-gold/40'
          : 'bg-black/60 text-gray-200 border border-white/15'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isNew ? 'bg-champagne-gold' : 'bg-gray-400'}`} />
      {badgeLabel}
    </span>

    <span className="absolute bottom-2.5 right-2.5 rounded-md border border-neutral-300 bg-white px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-neutral-950 shadow">
      {vehicle.plate.toUpperCase()}
    </span>
  </div>
);

export const VehicleComparisonCard: React.FC<VehicleComparisonCardProps> = ({
  currentVehicle,
  requestedVehicle,
}) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* Vehículo Actual */}
      <div className="tb-admin-card rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400 block">
              Unidad actual
            </span>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
              {currentVehicle
                ? `${currentVehicle.brand} ${currentVehicle.model} ${currentVehicle.year}`
                : 'Sin vehículo activo previo'}
            </h3>
          </div>
          {currentVehicle && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-gray-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Activo ahora
            </span>
          )}
        </div>

        {currentVehicle ? (
          <>
            <VehiclePhotoFrame vehicle={currentVehicle} badgeLabel="Actual" />

            <div className="rounded-xl border border-gray-200/80 dark:border-white/[0.07] bg-gray-50/70 dark:bg-white/[0.02] px-3.5 py-2">
              <SpecRow label="Marca y modelo" value={`${currentVehicle.brand} ${currentVehicle.model}`} />
              <SpecRow label="Año" value={currentVehicle.year} />
              <SpecRow label="Color" value={currentVehicle.color} />
              <SpecRow label="Patente" value={currentVehicle.plate.toUpperCase()} mono />
              <SpecRow label="Categoría / tipo" value={currentVehicle.vehicleType} />
              <SpecRow label="Plazas" value={`${currentVehicle.seatCount} pasajeros`} />
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-300 dark:border-white/15 p-8 text-center text-xs text-gray-500 dark:text-gray-400">
            El conductor no tiene otra unidad activa registrada actualmente.
          </div>
        )}
      </div>

      {/* Vehículo Solicitado */}
      <div className="tb-admin-card tb-admin-card-gold rounded-2xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-champagne-gold flex items-center gap-1">
              <span>Unidad solicitada</span>
              <ArrowRight className="w-3 h-3" />
            </span>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">
              {requestedVehicle.brand} {requestedVehicle.model} {requestedVehicle.year}
            </h3>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1">
              <Palette className="w-3 h-3" />
              {requestedVehicle.color}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3 h-3" />
              {requestedVehicle.seatCount}
            </span>
          </div>
        </div>

        <VehiclePhotoFrame vehicle={requestedVehicle} badgeLabel="Nuevo vehículo" isNew />

        <div className="rounded-xl border border-gray-200/80 dark:border-white/[0.07] bg-gray-50/70 dark:bg-white/[0.02] px-3.5 py-2">
          <SpecRow
            label="Marca y modelo"
            value={`${requestedVehicle.brand} ${requestedVehicle.model}`}
            highlight={formatDiff(
              currentVehicle ? `${currentVehicle.brand} ${currentVehicle.model}` : null,
              `${requestedVehicle.brand} ${requestedVehicle.model}`,
            )}
          />
          <SpecRow
            label="Año"
            value={requestedVehicle.year}
            highlight={formatDiff(currentVehicle?.year, requestedVehicle.year)}
          />
          <SpecRow
            label="Color"
            value={requestedVehicle.color}
            highlight={formatDiff(currentVehicle?.color, requestedVehicle.color)}
          />
          <SpecRow
            label="Patente"
            value={requestedVehicle.plate.toUpperCase()}
            highlight={formatDiff(currentVehicle?.plate, requestedVehicle.plate)}
            mono
          />
          <SpecRow
            label="Categoría / tipo"
            value={requestedVehicle.vehicleType}
            highlight={formatDiff(currentVehicle?.vehicleType, requestedVehicle.vehicleType)}
          />
          <SpecRow label="N° de chasis" value={requestedVehicle.chassisNumber} mono />
          <SpecRow label="N° de motor" value={requestedVehicle.engineNumber} mono />
        </div>
      </div>
    </div>
  );
};
