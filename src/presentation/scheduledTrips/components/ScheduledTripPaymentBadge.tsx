import React from 'react';
import type { ScheduledTripPayment } from '../../../core/scheduledTrips/scheduledTripPayments.api';

interface ScheduledTripPaymentBadgeProps {
  prepaidAt: string | null;
  /** En efectivo no hay prepago: se cobra al terminar. */
  paymentMethod?: 'account_money' | 'cash';
  payments?: ScheduledTripPayment[];
}

/**
 * El estado de cobro de un reservado no es un campo propio del viaje: se
 * deriva de `prepaid_at` (ya acreditado) y, si hay pagos cargados, de si
 * alguno quedo `requires_refund` (cobro duplicado, prioridad sobre "Pagado"
 * porque hay que reembolsar a mano).
 */
export const ScheduledTripPaymentBadge: React.FC<ScheduledTripPaymentBadgeProps> = ({
  prepaidAt,
  paymentMethod,
  payments,
}) => {
  const needsRefund = payments?.some((payment) => payment.status === 'requires_refund');

  const config = needsRefund
    ? {
        label: 'Requiere reembolso',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-600 dark:text-red-400',
      }
    : paymentMethod === 'cash'
      ? {
          label: 'Efectivo',
          dotClass: 'bg-gray-400 dark:bg-gray-400',
          textClass: 'text-gray-600 dark:text-gray-300',
        }
      : prepaidAt
        ? {
            label: 'Pagado',
            dotClass: 'bg-emerald-500 dark:bg-emerald-400',
            textClass: 'text-emerald-700 dark:text-emerald-400',
          }
        : {
            label: 'Pendiente',
            dotClass: 'bg-amber-500 dark:bg-amber-400',
            textClass: 'text-amber-700 dark:text-amber-400',
          };

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none ${config.textClass}`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${config.dotClass}`} />
      {config.label}
    </span>
  );
};
