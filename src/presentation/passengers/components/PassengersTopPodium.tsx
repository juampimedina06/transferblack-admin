import React from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import type {
  PassengerLoyaltyTier,
  TopPassengerItem,
} from '../../../core/passengers/interfaces/passenger.interface';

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

const TIER_UPPER_LABELS: Record<PassengerLoyaltyTier, string> = {
  BLACK: 'NIVEL BLACK',
  GOLD: 'NIVEL ORO',
  SILVER: 'NIVEL PLATA',
  BRONZE: 'NIVEL BRONCE',
};

export const PassengersTopPodium: React.FC<PassengersTopPodiumProps> = ({
  topPassengers,
  periodLabel,
  isRefreshing,
}) => {
  const navigate = useNavigate();

  if (topPassengers.length === 0) return null;

  return (
    <section
      aria-label={`Top 3 pasajeros · ${periodLabel}`}
      className={clsx(
        'grid grid-cols-1 md:grid-cols-3 gap-4 transition-opacity duration-200',
        isRefreshing && 'opacity-75',
      )}
    >
      {topPassengers.slice(0, 3).map((passenger, index) => {
        const isFirst = index === 0;
        const tierLabel = TIER_UPPER_LABELS[passenger.loyaltyTier] ?? 'NIVEL BRONCE';

        return (
          <button
            key={passenger.id}
            type="button"
            onClick={() => navigate(`/pasajeros/${passenger.id}`)}
            className={clsx(
              'text-left rounded-2xl border p-5 transition-all cursor-pointer group shadow-sm',
              isFirst
                ? 'bg-white dark:bg-dark-surface border-champagne-gold/60 hover:border-champagne-gold'
                : 'bg-white dark:bg-dark-surface border-gray-200/80 dark:border-dark-border hover:border-gray-300 dark:hover:border-white/20',
            )}
          >
            <p
              className={clsx(
                'text-[10.5px] font-semibold uppercase tracking-wider',
                isFirst
                  ? 'text-amber-700 dark:text-champagne-gold'
                  : 'text-gray-500 dark:text-gray-400',
              )}
            >
              {tierLabel} · {index + 1}°
            </p>

            <p className="text-lg font-bold text-gray-900 dark:text-white truncate mt-1.5 group-hover:text-amber-700 dark:group-hover:text-champagne-gold transition-colors">
              {passenger.fullName || passenger.email || 'Pasajero'}
            </p>

            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400 tabular-nums">
              <span>
                <strong className="font-semibold text-gray-700 dark:text-gray-200">
                  <AnimatedNumber value={passenger.completedTrips} />
                </strong>{' '}
                {passenger.completedTrips === 1 ? 'viaje completado' : 'viajes completados'}
              </span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {formatArs(passenger.totalSpent)}
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
};
