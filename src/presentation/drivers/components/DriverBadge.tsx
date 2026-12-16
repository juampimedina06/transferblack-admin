import React from 'react';
import type { DriverListItem } from '../../../core/drivers/interfaces/driver.interface';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface DriverBadgeProps {
  status: DriverListItem['approvalStatus'];
  className?: string;
}

export const DriverBadge: React.FC<DriverBadgeProps> = ({ status, className }) => {
  const getBadgeConfig = () => {
    switch (status) {
      case 'pending':
        return {
          label: 'Pendiente',
          text: 'text-amber-700 dark:text-amber-400',
          dot: 'bg-amber-500 dark:bg-amber-400',
        };
      case 'approved':
        return {
          label: 'Aprobado',
          text: 'text-emerald-700 dark:text-emerald-400',
          dot: 'bg-emerald-500 dark:bg-emerald-400',
        };
      case 'rejected':
        return {
          label: 'Rechazado',
          text: 'text-red-600 dark:text-red-400',
          dot: 'bg-red-500 dark:bg-red-400',
        };
      case 'suspended_debt':
        return {
          label: 'Pausado por deuda',
          text: 'text-red-700 dark:text-red-400',
          dot: 'bg-red-500 dark:bg-red-400',
        };
      case 'suspended_documents':
        return {
          label: 'Pausado por doc.',
          text: 'text-red-600 dark:text-red-400',
          dot: 'bg-red-500 dark:bg-red-400',
        };
      case 'suspended':
        return {
          label: 'Suspendido',
          text: 'text-gray-600 dark:text-gray-400',
          dot: 'bg-gray-400 dark:bg-gray-500',
        };
      default:
        return {
          label: status,
          text: 'text-gray-600 dark:text-gray-400',
          dot: 'bg-gray-400 dark:bg-gray-500',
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
      aria-label={`Estado: ${config.label}`}
    >
      <span className={clsx('w-2 h-2 rounded-full shrink-0', config.dot)} />
      {config.label}
    </span>
  );
};
