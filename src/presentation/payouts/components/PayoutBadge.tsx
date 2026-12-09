import React from 'react';
import type { AdminPayoutStatus, AdminPayoutType } from '../../../core/payouts/interfaces/payout.interface';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Clock } from 'lucide-react';

interface PayoutBadgeProps {
  status: AdminPayoutStatus;
  className?: string;
}

export const PayoutBadge: React.FC<PayoutBadgeProps> = ({ status, className }) => {
  const getBadgeConfig = () => {
    switch (status) {
      case 'pending':
      case 'requested':
        return {
          label: 'Pendiente',
          text: 'text-amber-700 dark:text-amber-400',
          dot: 'bg-amber-500 animate-pulse',
        };
      case 'processing':
      case 'approved':
        return {
          label: 'En proceso',
          text: 'text-sky-700 dark:text-sky-400',
          dot: 'bg-sky-500',
        };
      case 'completed':
      case 'paid':
        return {
          label: 'Completado',
          text: 'text-emerald-700 dark:text-emerald-400',
          dot: 'bg-emerald-500',
        };
      case 'failed':
      case 'rejected':
        return {
          label: 'Rechazado',
          text: 'text-red-600 dark:text-red-400',
          dot: 'bg-red-500',
        };
      default:
        return {
          label: status,
          text: 'text-gray-600 dark:text-gray-400',
          dot: 'bg-gray-400',
        };
    }
  };

  const config = getBadgeConfig();

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
          config.text,
        ),
        className,
      )}
    >
      <span className={clsx('w-2 h-2 rounded-full shrink-0', config.dot)} />
      {config.label}
    </span>
  );
};

interface PayoutTypeBadgeProps {
  type?: AdminPayoutType | string | null;
  className?: string;
  showFeeLabel?: boolean;
}

export const PayoutTypeBadge: React.FC<PayoutTypeBadgeProps> = ({
  type,
  className,
  showFeeLabel = false,
}) => {
  const isWeekly = type === 'weekly';

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap select-none',
          isWeekly
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-sky-700 dark:text-sky-400',
        ),
        className,
      )}
    >
      <span>{isWeekly ? 'Semanal' : 'Inmediato'}</span>
      {showFeeLabel && (
        <span className="opacity-75 font-normal">
          {isWeekly ? '(Sin fee)' : '($500 fee)'}
        </span>
      )}
    </span>
  );
};

interface PayoutOutsideHoursBadgeProps {
  className?: string;
}

export const PayoutOutsideHoursBadge: React.FC<PayoutOutsideHoursBadgeProps> = ({ className }) => {
  return (
    <span
      title="Solicitado fuera del horario hábil de procesamiento (8:00 a 20:00)"
      className={twMerge(
        'inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap select-none',
        className,
      )}
    >
      <Clock className="w-3 h-3 shrink-0" />
      <span>Fuera de hora (8:00 - 20:00)</span>
    </span>
  );
};
