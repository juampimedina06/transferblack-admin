import React from 'react';
import { Car, User, Users } from 'lucide-react';
import type { PromotionTargetAudience } from '../../../core/promotions/interfaces/promotion.interface';

const AUDIENCE_META: Record<
  PromotionTargetAudience,
  { label: string; Icon: React.ElementType; textClass: string }
> = {
  PASSENGER: {
    label: 'Solo pasajeros',
    Icon: User,
    textClass: 'text-sky-700 dark:text-sky-400',
  },
  DRIVER: {
    label: 'Solo choferes',
    Icon: Car,
    textClass: 'text-amber-700 dark:text-champagne-gold',
  },
  BOTH: {
    label: 'Pasajeros y choferes',
    Icon: Users,
    textClass: 'text-violet-700 dark:text-violet-400',
  },
};

interface PromotionAudienceBadgeProps {
  audience?: PromotionTargetAudience | null;
}

export const PromotionAudienceBadge: React.FC<PromotionAudienceBadgeProps> = ({
  audience,
}) => {
  const resolved: PromotionTargetAudience = audience ?? 'PASSENGER';
  const { label, Icon, textClass } = AUDIENCE_META[resolved] ?? AUDIENCE_META.PASSENGER;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap select-none ${textClass}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {label}
    </span>
  );
};
