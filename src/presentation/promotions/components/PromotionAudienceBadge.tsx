import React from 'react';
import { cva } from 'class-variance-authority';
import { Car, User, Users } from 'lucide-react';
import type { PromotionTargetAudience } from '../../../core/promotions/interfaces/promotion.interface';

const audienceBadgeVariants = cva(
  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap transition-colors',
  {
    variants: {
      audience: {
        PASSENGER:
          'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
        DRIVER:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-champagne-gold/15 dark:text-champagne-gold dark:border-champagne-gold/30',
        BOTH:
          'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
      },
    },
  },
);

const AUDIENCE_META: Record<
  PromotionTargetAudience,
  { label: string; Icon: React.ElementType }
> = {
  PASSENGER: { label: 'Solo pasajeros', Icon: User },
  DRIVER: { label: 'Solo choferes', Icon: Car },
  BOTH: { label: 'Pasajeros y choferes', Icon: Users },
};

interface PromotionAudienceBadgeProps {
  audience?: PromotionTargetAudience | null;
}

export const PromotionAudienceBadge: React.FC<PromotionAudienceBadgeProps> = ({
  audience,
}) => {
  const resolved: PromotionTargetAudience = audience ?? 'PASSENGER';
  const { label, Icon } = AUDIENCE_META[resolved] ?? AUDIENCE_META.PASSENGER;

  return (
    <span className={audienceBadgeVariants({ audience: resolved })}>
      <Icon className="w-3 h-3 shrink-0" />
      {label}
    </span>
  );
};
