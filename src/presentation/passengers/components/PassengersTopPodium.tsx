import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Trophy } from 'lucide-react';
import clsx from 'clsx';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import type { TopPassengerItem } from '../../../core/passengers/interfaces/passenger.interface';
import { PassengerLoyaltyTierLabel } from './PassengerLoyaltyTierLabel';

interface PassengersTopPodiumProps {
  topPassengers: TopPassengerItem[];
  periodLabel: string;
  isRefreshing: boolean;
}

const formatArs = (value: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

const RANK_ACCENTS = [
  'border-champagne-gold/60 bg-gradient-to-br from-amber-50/70 via-white to-white dark:from-champagne-gold/15 dark:via-dark-surface dark:to-dark-surface',
  'border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface',
  'border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface',
];

const RANK_NUMBER_CLASSES = [
  'bg-champagne-gold text-obsidian',
  'bg-gray-200 dark:bg-white/15 text-gray-800 dark:text-white',
  'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300',
];

export const PassengersTopPodium: React.FC<PassengersTopPodiumProps> = ({
  topPassengers,
  periodLabel,
  isRefreshing,
}) => {
  const navigate = useNavigate();

  if (topPassengers.length === 0) return null;

  return (
    <section
      className={clsx(
        'space-y-3 transition-opacity duration-200',
        isRefreshing && 'opacity-80',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-champagne-gold" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Top 3 pasajeros · {periodLabel}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topPassengers.slice(0, 3).map((passenger, index) => (
          <button
            key={passenger.id}
            type="button"
            onClick={() => navigate(`/pasajeros/${passenger.id}`)}
            className={`text-left rounded-2xl border p-4 shadow-sm hover:border-champagne-gold/70 transition-all cursor-pointer group ${
              RANK_ACCENTS[index] ?? RANK_ACCENTS[1]
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    RANK_NUMBER_CLASSES[index] ?? RANK_NUMBER_CLASSES[1]
                  }`}
                >
                  #{index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 dark:text-white truncate group-hover:text-amber-700 dark:group-hover:text-champagne-gold transition-colors">
                    {passenger.fullName || passenger.email || 'Pasajero'}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                    {passenger.email || 'Sin email'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-champagne-gold shrink-0 mt-1 transition-colors" />
            </div>

            <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-dark-border flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white tabular-nums leading-none">
                  <AnimatedNumber value={passenger.completedTrips} />{' '}
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {passenger.completedTrips === 1 ? 'viaje' : 'viajes'}
                  </span>
                </p>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatArs(passenger.totalSpent)}
                </p>
              </div>
              <PassengerLoyaltyTierLabel tier={passenger.loyaltyTier} />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
