import React from 'react';
import type { PassengerLoyaltyTier } from '../../../core/passengers/interfaces/passenger.interface';

interface PassengerLoyaltyTierLabelProps {
  tier?: PassengerLoyaltyTier | null;
}

const TIER_META: Record<
  PassengerLoyaltyTier,
  { label: string; dotClass: string; textClass: string }
> = {
  BLACK: {
    label: 'Black',
    dotClass: 'bg-gray-900 dark:bg-champagne-gold ring-2 ring-champagne-gold/30',
    textClass: 'text-gray-900 dark:text-champagne-gold font-bold',
  },
  GOLD: {
    label: 'Oro',
    dotClass: 'bg-amber-400 dark:bg-champagne-gold',
    textClass: 'text-amber-700 dark:text-amber-300 font-semibold',
  },
  SILVER: {
    label: 'Plata',
    dotClass: 'bg-slate-400 dark:bg-slate-300',
    textClass: 'text-slate-600 dark:text-slate-200 font-semibold',
  },
  BRONZE: {
    label: 'Bronce',
    dotClass: 'bg-orange-400 dark:bg-orange-400',
    textClass: 'text-orange-700 dark:text-orange-300 font-semibold',
  },
};

export const PassengerLoyaltyTierLabel: React.FC<PassengerLoyaltyTierLabelProps> = ({ tier }) => {
  const resolved: PassengerLoyaltyTier = tier ?? 'BRONZE';
  const { label, dotClass, textClass } = TIER_META[resolved] ?? TIER_META.BRONZE;

  return (
    <span
      className={`inline-flex items-center gap-2 text-xs whitespace-nowrap select-none ${textClass}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
      {label}
    </span>
  );
};
