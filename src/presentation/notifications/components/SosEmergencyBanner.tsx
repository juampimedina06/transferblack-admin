import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Loader2, MapPin, ShieldAlert, VolumeX } from 'lucide-react';
import { extractApiErrorMessage } from '../../../core/api/adminApi';
import { resolveSosEvent } from '../../../core/notifications/sosEvents.api';
import { useNotificationsStore } from '../store/useNotificationsStore';

export const SosEmergencyBanner: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const activeSosAlerts = useNotificationsStore((state) => state.activeSosAlerts);
  const acknowledgeSosAlert = useNotificationsStore((state) => state.acknowledgeSosAlert);
  const removeSosAlert = useNotificationsStore((state) => state.removeSosAlert);

  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (activeSosAlerts.length === 0) return null;

  const latest = activeSosAlerts[0];
  const driverName = latest.driver
    ? `${latest.driver.firstName ?? ''} ${latest.driver.lastName ?? ''}`.trim()
    : '';
  const coords =
    latest.lat !== null && latest.lng !== null
      ? `${latest.lat.toFixed(5)}, ${latest.lng.toFixed(5)}`
      : 'sin coordenadas';

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError('Ingresá una nota breve de resolución.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await resolveSosEvent(latest.id, note.trim());
      removeSosAlert(latest.id);
      void queryClient.invalidateQueries({ queryKey: ['admin-sos-events'] });
      setIsResolveOpen(false);
      setNote('');
    } catch (err) {
      setError(extractApiErrorMessage(err, 'No se pudo resolver el SOS.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="alert"
      className="bg-red-600 dark:bg-danger-mineral border-b border-red-400/50 text-white px-4 lg:px-8 py-3 z-20 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 animate-pulse">
            <ShieldAlert className="w-5 h-5 text-white" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider">
              Emergencia SOS activada{activeSosAlerts.length > 1 ? ` (${activeSosAlerts.length} activas)` : ''}
            </p>
            <p className="text-xs text-red-100 truncate">
              {driverName ? `${driverName} · ` : ''}
              {latest.driver?.phone ? `Tel: ${latest.driver.phone} · ` : ''}
              Coordenadas: {coords}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate(latest.tripId ? `/viajes?tripId=${latest.tripId}` : '/mapa')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-red-700 text-xs font-bold hover:bg-red-50 transition-colors cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            Ver viaje / mapa
          </button>
          <button
            type="button"
            onClick={() => acknowledgeSosAlert(latest.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/25 hover:bg-black/40 border border-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <VolumeX className="w-3.5 h-3.5" />
            Silenciar
          </button>
          <button
            type="button"
            onClick={() => {
              setIsResolveOpen((prev) => !prev);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Resolver SOS
          </button>
        </div>
      </div>

      {isResolveOpen && (
        <form onSubmit={handleResolveSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota de resolución (ej. Contactado por teléfono, falsa alarma / asistencia enviada)..."
            aria-label="Nota de resolución SOS"
            className="flex-1 px-3 py-1.5 rounded-lg bg-black/30 border border-white/25 text-xs text-white placeholder:text-red-200/70 focus:outline-none focus:border-white"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-white text-red-700 text-xs font-bold hover:bg-red-50 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Confirmar resolución
          </button>
          {error && <p className="text-xs text-amber-200">{error}</p>}
        </form>
      )}
    </div>
  );
};
