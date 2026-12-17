import React, { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, GripVertical, Plus, Route, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { createManualTrip } from '../../../core/trips/actions/createManualTrip.action';
import { getPricingSettings } from '../../../core/settings/pricingSettings.api';
import type { ScheduledTripPointFormValues } from '../../../core/scheduledTrips/scheduledTrip.api';
import { extractApiErrorMessage } from '../../../core/api/adminApi';
import { PersonPicker, type PickedPerson } from '../../components/common/PersonPicker';
import { AddressAutocompleteField } from '../../scheduledTrips/components/AddressAutocompleteField';

interface ManualTripModalProps {
  onClose: () => void;
}

interface RouteRow {
  id: number;
  point: ScheduledTripPointFormValues | null;
}

const MAX_STOPS = 2;
const routeControlClass = 'rounded p-1 text-gray-500 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10 disabled:opacity-40';
const ROUTE_PREFERENCE_SHORT: Record<'fastest' | 'shortest', string> = {
  fastest: 'Ruta más rápida',
  shortest: 'Ruta más corta en km',
};

/**
 * "Nuevo viaje manual": un viaje inmediato en efectivo para un pasajero que
 * llamo por telefono. Sale por el mismo camino que la app (cotiza, confirma y
 * busca conductor); para viajes con fecha y hora esta "Nueva reserva".
 */
export const ManualTripModal: React.FC<ManualTripModalProps> = ({ onClose }) => {
  const navigate = useNavigate();
  const [passenger, setPassenger] = useState<PickedPerson | null>(null);
  const [origin, setOrigin] = useState<ScheduledTripPointFormValues | null>(null);
  const [routeRows, setRouteRows] = useState<RouteRow[]>([{ id: 0, point: null }]);
  const [selectedServiceCode, setSelectedServiceCode] = useState<string | null>(null);
  const nextRowId = useRef(1);
  const draggedRowId = useRef<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pricingQuery = useQuery({
    queryKey: ['pricing-settings'],
    queryFn: getPricingSettings,
    staleTime: 60_000,
  });

  const activeCategories = useMemo(
    () => (pricingQuery.data?.service_types ?? []).filter((st) => st.is_active),
    [pricingQuery.data],
  );

  const effectiveServiceCode = useMemo(() => {
    if (selectedServiceCode && activeCategories.some((c) => c.code === selectedServiceCode)) {
      return selectedServiceCode;
    }
    return activeCategories[0]?.code ?? undefined;
  }, [selectedServiceCode, activeCategories]);

  const points = [origin, ...routeRows.map((row) => row.point)];
  const duplicate = points.some((point, index) => {
    const previous = points[index - 1];
    return point && previous && point.lat === previous.lat && point.lng === previous.lng;
  });
  const canSubmit = Boolean(passenger) && points.every(Boolean) && !duplicate && !isSubmitting;

  const addStop = () => {
    const row = { id: nextRowId.current++, point: null };
    setRouteRows((rows) => rows.length <= MAX_STOPS ? [...rows.slice(0, -1), row, rows[rows.length - 1]] : rows);
  };

  const moveRow = (fromId: number, toId: number) => {
    if (fromId === toId) return;
    setRouteRows((rows) => {
      const from = rows.findIndex((row) => row.id === fromId);
      const to = rows.findIndex((row) => row.id === toId);
      if (from < 0 || to < 0 || !rows[from].point) return rows;
      const reordered = [...rows];
      reordered.splice(to, 0, ...reordered.splice(from, 1));
      return reordered;
    });
    setError(null);
  };

  const submit = async () => {
    if (!canSubmit || !passenger || !points.every((point) => point !== null)) return;
    const [departure, ...remaining] = points;
    const destination = remaining[remaining.length - 1];
    setIsSubmitting(true);
    setError(null);
    try {
      const trip = await createManualTrip({
        passengerUserId: passenger.id,
        origin: departure,
        stops: remaining.slice(0, -1),
        destination,
        ...(effectiveServiceCode ? { serviceTypeCode: effectiveServiceCode } : {}),
      });
      onClose();
      navigate(`/viajes?tripId=${trip.trip_id}`);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'No pudimos pedir el viaje.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Nuevo viaje manual">
      <div className="m-auto w-full max-w-lg shrink-0 rounded-xl bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-dark-border">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">Nuevo viaje manual</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Inmediato y en efectivo. Para otra fecha usá "Nueva reserva".</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-700 dark:hover:text-white" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <fieldset disabled={isSubmitting} className="min-w-0 p-5 space-y-4" aria-label="Datos del viaje">
          <PersonPicker label="Pasajero" kind="passenger" value={passenger} onChange={setPassenger} />

          {/* Selector de categoría (Prioridad / Estándar) */}
          {activeCategories.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Categoría del servicio
              </span>
              <div
                className={`grid gap-2 ${
                  activeCategories.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {activeCategories.map((cat) => {
                  const isSelected = effectiveServiceCode === cat.code;
                  const routeHint =
                    ROUTE_PREFERENCE_SHORT[cat.route_preference ?? 'fastest'] ?? 'Ruta más rápida';
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedServiceCode(cat.code)}
                      className={`text-left rounded-xl border px-3 py-2 transition-all ${
                        isSelected
                          ? 'border-champagne-gold bg-amber-50/70 dark:bg-champagne-gold/15 text-gray-900 dark:text-white shadow-sm'
                          : 'border-gray-200 dark:border-dark-border bg-white dark:bg-white/[0.03] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="block text-xs font-bold">{cat.name}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                        <Route className="w-3 h-3 text-champagne-gold shrink-0" />
                        {routeHint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <AddressAutocompleteField label="Origen" value={origin} onChange={setOrigin} />
          {routeRows.map((row, index) => {
            const isDestination = index === routeRows.length - 1;
            const label = isDestination ? 'Destino' : `Parada ${index + 1}`;
            return (
              <div
                key={row.id}
                className="flex items-start gap-2"
                onDragOver={(event) => {
                  if (draggedRowId.current === null || isSubmitting) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(event) => {
                  if (draggedRowId.current === null || isSubmitting) return;
                  event.preventDefault();
                  moveRow(draggedRowId.current, row.id);
                  draggedRowId.current = null;
                }}
              >
                <div className="min-w-0 flex-1">
                  <AddressAutocompleteField label={label} value={row.point} onChange={(point) => {
                    setRouteRows((rows) => rows.map((entry) => entry.id === row.id ? { ...entry, point } : entry));
                    setError(null);
                  }} />
                </div>
                {routeRows.length > 1 && (
                  <div className="flex items-center gap-0.5 pt-6">
                    <span
                      draggable={Boolean(row.point) && !isSubmitting}
                      onDragStart={(event) => {
                        draggedRowId.current = row.id;
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', label);
                      }}
                      onDragEnd={() => { draggedRowId.current = null; }}
                      className={row.point ? 'cursor-grab p-1 text-gray-500' : 'p-1 text-gray-300'}
                      title={`Arrastrar ${label.toLowerCase()}`}
                      aria-hidden="true"
                    ><GripVertical size={16} /></span>
                    <button type="button" className={routeControlClass} aria-label={`Mover ${label.toLowerCase()} arriba`} disabled={!row.point || index === 0} onClick={() => moveRow(row.id, routeRows[index - 1].id)}><ArrowUp size={16} /></button>
                    <button type="button" className={routeControlClass} aria-label={`Mover ${label.toLowerCase()} abajo`} disabled={!row.point || isDestination} onClick={() => moveRow(row.id, routeRows[index + 1].id)}><ArrowDown size={16} /></button>
                    {!isDestination && (
                      <button type="button" className={routeControlClass} aria-label={`Eliminar ${label.toLowerCase()}`} onClick={() => {
                        setRouteRows((rows) => rows.filter((entry) => entry.id !== row.id));
                        setError(null);
                      }}><X size={16} /></button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <button type="button" disabled={routeRows.length > MAX_STOPS} onClick={addStop} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-dark-border dark:text-gray-200 dark:hover:bg-white/5">
            <Plus size={16} /> Agregar parada <span className="text-xs text-gray-500 dark:text-gray-400">({routeRows.length - 1}/{MAX_STOPS})</span>
          </button>
          {duplicate && <p role="alert" className="text-xs text-red-600 dark:text-red-400">Dos puntos consecutivos del recorrido no pueden ser el mismo lugar.</p>}
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </fieldset>

        <div className="flex justify-end gap-2 p-5 border-t border-gray-100 dark:border-dark-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-dark-border text-gray-700 dark:text-gray-200"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-champagne-gold text-obsidian hover:brightness-105 disabled:opacity-50"
          >
            {isSubmitting ? 'Pidiendo...' : 'Pedir viaje'}
          </button>
        </div>
      </div>
    </div>
  );
};
