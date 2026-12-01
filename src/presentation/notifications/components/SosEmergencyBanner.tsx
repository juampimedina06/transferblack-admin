import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, MapPin, ShieldAlert } from 'lucide-react';
import { useNotificationsStore } from '../store/useNotificationsStore';

export const SosEmergencyBanner: React.FC = () => {
  const navigate = useNavigate();
  const activeSosAlerts = useNotificationsStore((state) => state.activeSosAlerts);
  const acknowledgeSosAlert = useNotificationsStore((state) => state.acknowledgeSosAlert);

  if (activeSosAlerts.length === 0) return null;

  const latest = activeSosAlerts[0];

  return (
    <div
      role="alert"
      className="bg-red-600 dark:bg-danger-mineral border-b border-red-400/50 text-white px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 z-20"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0 animate-pulse">
          <ShieldAlert className="w-5 h-5 text-white" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider">
            Emergencia SOS activada{activeSosAlerts.length > 1 ? ` (${activeSosAlerts.length} activas)` : ''}
          </p>
          <p className="text-xs text-red-100 truncate">
            Coordenadas: {latest.lat.toFixed(5)}, {latest.lng.toFixed(5)} · Viaje {latest.tripId}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navigate(latest.tripId ? `/viajes?tripId=${latest.tripId}` : '/mapa')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-red-700 text-xs font-bold hover:bg-red-50 transition-colors cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5" />
          Ver viaje / mapa
        </button>
        <button
          type="button"
          onClick={() => acknowledgeSosAlert(latest.id)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/25 hover:bg-black/40 border border-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          Reconocer y silenciar
        </button>
      </div>
    </div>
  );
};
