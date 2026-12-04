import React from 'react';
import type { TripStatus } from '../../../core/trips/interfaces/trip.interface';

interface TripsBadgeProps {
  status: TripStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  TripStatus,
  { label: string; text: string; dot: string }
> = {
  in_progress: {
    label: 'En viaje',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500 animate-pulse',
  },
  driver_arrived: {
    label: 'Conductor llegó',
    text: 'text-sky-700 dark:text-sky-400',
    dot: 'bg-sky-500',
  },
  driver_arriving: {
    label: 'En camino',
    text: 'text-sky-700 dark:text-sky-400',
    dot: 'bg-sky-500',
  },
  assigned: {
    label: 'Asignado',
    text: 'text-blue-700 dark:text-blue-400',
    dot: 'bg-blue-500',
  },
  searching: {
    label: 'Buscando',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500 animate-pulse',
  },
  scheduled: {
    label: 'Programado',
    text: 'text-violet-700 dark:text-violet-400',
    dot: 'bg-violet-500',
  },
  completed: {
    label: 'Completado',
    text: 'text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelado',
    text: 'text-red-600 dark:text-red-400',
    dot: 'bg-red-500',
  },
  draft: {
    label: 'Borrador',
    text: 'text-gray-600 dark:text-gray-400',
    dot: 'bg-gray-400',
  },
};

export const TripsBadge: React.FC<TripsBadgeProps> = ({ status, className = '' }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.draft;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none ${config.text} ${className}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${config.dot}`} />
      {config.label}
    </span>
  );
};
