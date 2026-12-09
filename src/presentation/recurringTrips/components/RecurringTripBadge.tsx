import React from 'react';
import clsx from 'clsx';
import type { RecurringTripStatus, RecurringCycleStatus } from '../../../core/recurringTrips/recurringTrip.interface';

interface RecurringTripBadgeProps {
  status: RecurringTripStatus;
  className?: string;
}

export const RecurringTripBadge: React.FC<RecurringTripBadgeProps> = ({ status, className }) => {
  const config: Record<RecurringTripStatus, { label: string; text: string; dot: string }> = {
    active: {
      label: 'Activo',
      text: 'text-emerald-700 dark:text-emerald-400',
      dot: 'bg-emerald-500',
    },
    paused: {
      label: 'Pausado',
      text: 'text-amber-700 dark:text-amber-400',
      dot: 'bg-amber-500',
    },
    cancelled: {
      label: 'Cancelado',
      text: 'text-red-600 dark:text-red-400',
      dot: 'bg-red-500',
    },
  };

  const current = config[status] ?? config.active;

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
        current.text,
        className,
      )}
    >
      <span className={clsx('w-2 h-2 rounded-full shrink-0', current.dot)} />
      {current.label}
    </span>
  );
};

interface RecurringCycleBadgeProps {
  status: RecurringCycleStatus;
  className?: string;
}

export const RecurringCycleBadge: React.FC<RecurringCycleBadgeProps> = ({ status, className }) => {
  const config: Record<RecurringCycleStatus, { label: string; text: string; dot: string }> = {
    pending_payment: {
      label: 'Pendiente de cobro',
      text: 'text-amber-700 dark:text-amber-400',
      dot: 'bg-amber-500',
    },
    paid: {
      label: 'Cobrado',
      text: 'text-emerald-700 dark:text-emerald-400',
      dot: 'bg-emerald-500',
    },
    expired: {
      label: 'Vencido',
      text: 'text-gray-500 dark:text-gray-400',
      dot: 'bg-gray-400',
    },
    cancelled: {
      label: 'Cancelado',
      text: 'text-red-600 dark:text-red-400',
      dot: 'bg-red-500',
    },
  };

  const current = config[status] ?? config.pending_payment;

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap select-none',
        current.text,
        className,
      )}
    >
      <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', current.dot)} />
      {current.label}
    </span>
  );
};
