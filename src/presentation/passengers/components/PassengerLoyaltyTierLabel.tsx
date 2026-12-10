import React from 'react';
import { Award, Crown, Medal } from 'lucide-react';
import type { PassengerLoyaltyTier } from '../../../core/passengers/interfaces/passenger.interface';

interface PassengerLoyaltyTierLabelProps {
  tier?: PassengerLoyaltyTier | null;
}

const TIER_META: Record<
  PassengerLoyaltyTier,
  { label: string; textClass: string; Icon: React.ElementType }
> = {
  BLACK: {
    label: 'Black',
    textClass: 'text-obsidian dark:text-champagne-gold font-bold',
    Icon: Crown,
  },
  GOLD: {
    label: 'Oro',
    textClass: 'text-amber-700 dark:text-amber-400 font-semibold',
    Icon: Award,
  },
  SILVER: {
    label: 'Plata',
    textClass: 'text-slate-600 dark:text-slate-300 font-semibold',
    Icon: Medal,
  },
  BRONZE: {
    label: 'Bronce',
    textClass: 'text-orange-700 dark:text-orange-400 font-medium',
    Icon: Medal,
  },
};

export const PassengerLoyaltyTierLabel: React.FC<PassengerLoyaltyTierLabelProps> = ({ tier }) => {
  const resolved: PassengerLoyaltyTier = tier ?? 'BRONZE';
  const { label, textClass, Icon } = TIER_META[resolved] ?? TIER_META.BRONZE;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs whitespace-nowrap select-none ${textClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {label}
    </span>
  );
};
