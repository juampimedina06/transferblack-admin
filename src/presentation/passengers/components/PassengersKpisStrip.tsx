import React from 'react';
import { AlertTriangle, Crown, Flame, Users } from 'lucide-react';
import clsx from 'clsx';
import { Card } from '../../components/common';
import { AnimatedNumber } from '../../components/common/AnimatedNumber';
import type { PassengersKpisData } from '../../../core/passengers/interfaces/passenger.interface';

interface PassengersKpisStripProps {
  data?: PassengersKpisData;
  isLoading: boolean;
  isRefreshing: boolean;
}

export const PassengersKpisStrip: React.FC<PassengersKpisStripProps> = ({
  data,
  isLoading,
  isRefreshing,
}) => {
  if (isLoading && !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <div className="flex items-center justify-between mb-3">
              <div className="h-3.5 w-28 rounded bg-gray-200 dark:bg-white/10" />
              <div className="h-10 w-10 rounded-xl bg-gray-200 dark:bg-white/10" />
            </div>
            <div className="h-7 w-20 rounded bg-gray-200 dark:bg-white/10 mb-2" />
            <div className="h-3 w-36 rounded bg-gray-100 dark:bg-white/5" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 transition-opacity duration-200',
        isRefreshing && 'opacity-80',
      )}
    >
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Activos en el período
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
              <AnimatedNumber value={data?.activeInPeriod ?? 0} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
          De{' '}
          <span className="font-semibold text-gray-700 dark:text-gray-200 tabular-nums">
            {(data?.totalPassengers ?? 0).toLocaleString('es-AR')}
          </span>{' '}
          pasajeros registrados
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Pasajeros frecuentes
            </p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
              <AnimatedNumber value={data?.frequentPassengers ?? 0} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
          Con 5 o más viajes completados
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Nivel VIP (Oro + Black)
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-champagne-gold mt-1 tabular-nums">
              <AnimatedNumber value={data?.vipCount ?? 0} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
          Elegibles para futuras recompensas
        </p>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              En riesgo de inactividad
            </p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
              <AnimatedNumber value={data?.atRiskCount ?? 0} />
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">
          Frecuentes con +30 días sin viajar
        </p>
      </Card>
    </div>
  );
};
