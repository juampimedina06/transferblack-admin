import React from 'react';
import type { VoucherStatus } from '../../../core/vouchers/interfaces/voucher-analytics.interface';

const STATUS_CONFIG: Record<
  VoucherStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  ISSUED: {
    label: 'Vigente',
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    textClass: 'text-sky-700 dark:text-sky-400',
  },
  REDEEMED: {
    label: 'Canjeado',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  EXPIRED: {
    label: 'Vencido',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  CANCELLED: {
    label: 'Cancelado',
    dotClass: 'bg-red-500 dark:bg-red-400',
    textClass: 'text-red-700 dark:text-red-400',
  },
};

interface VoucherStatusBadgeProps {
  status: VoucherStatus;
}

export const VoucherStatusBadge: React.FC<VoucherStatusBadgeProps> = ({ status }) => {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.ISSUED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none ${config.textClass}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${config.dotClass}`} />
      {config.label}
    </span>
  );
};
