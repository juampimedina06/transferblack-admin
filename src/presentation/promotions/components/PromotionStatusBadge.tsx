import React from 'react';
import type { PromotionComputedStatus } from '../../../core/promotions/interfaces/promotion.interface';

interface PromotionStatusBadgeProps {
  status: PromotionComputedStatus;
}

const STATUS_STYLE: Record<
  PromotionComputedStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  active: {
    label: 'Activa',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  scheduled: {
    label: 'Programada',
    dotClass: 'bg-violet-500 dark:bg-violet-400',
    textClass: 'text-violet-700 dark:text-violet-400',
  },
  paused: {
    label: 'Pausada',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  ended: {
    label: 'Finalizada',
    dotClass: 'bg-gray-400 dark:bg-gray-500',
    textClass: 'text-gray-500 dark:text-gray-400',
  },
};

export const PromotionStatusBadge: React.FC<PromotionStatusBadgeProps> = ({ status }) => {
  const cfg = STATUS_STYLE[status] ?? STATUS_STYLE.ended;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none ${cfg.textClass}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dotClass}`} />
      {cfg.label}
    </span>
  );
};
