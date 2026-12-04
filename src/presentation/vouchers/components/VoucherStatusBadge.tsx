import React from 'react';
import { cva } from 'class-variance-authority';
import type { VoucherStatus } from '../../../core/vouchers/interfaces/voucher-analytics.interface';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap',
  {
    variants: {
      status: {
        ISSUED:
          'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
        REDEEMED:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
        EXPIRED:
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
        CANCELLED:
          'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
      },
    },
  },
);

const STATUS_CONFIG: Record<VoucherStatus, { label: string; dotClass: string }> = {
  ISSUED: { label: 'Vigente', dotClass: 'bg-sky-500 dark:bg-sky-400' },
  REDEEMED: { label: 'Canjeado', dotClass: 'bg-emerald-500 dark:bg-emerald-400' },
  EXPIRED: { label: 'Vencido', dotClass: 'bg-amber-500 dark:bg-amber-400' },
  CANCELLED: { label: 'Cancelado', dotClass: 'bg-rose-500 dark:bg-rose-400' },
};

interface VoucherStatusBadgeProps {
  status: VoucherStatus;
}

export const VoucherStatusBadge: React.FC<VoucherStatusBadgeProps> = ({ status }) => {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.ISSUED;
  return (
    <span className={badgeVariants({ status })}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
      {config.label}
    </span>
  );
};
