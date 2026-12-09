import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface RefundClaimStatusBadgeProps {
  status: string;
  className?: string;
}

const STATUS_CONFIG: Record<string, { label: string; text: string; dot: string }> = {
  claim_required: {
    label: 'Pendiente',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500 animate-pulse',
  },
  processed: {
    label: 'Reembolsado',
    text: 'text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  failed: {
    label: 'Fallido',
    text: 'text-red-600 dark:text-red-400',
    dot: 'bg-red-500',
  },
};

export const RefundClaimStatusBadge: React.FC<RefundClaimStatusBadgeProps> = ({ status, className }) => {
  const config = STATUS_CONFIG[status] ?? {
    label: status,
    text: 'text-gray-600 dark:text-gray-400',
    dot: 'bg-gray-400',
  };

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
