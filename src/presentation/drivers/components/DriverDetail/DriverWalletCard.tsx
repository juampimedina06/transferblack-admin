import React, { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  HandCoins,
  Loader2,
  Lock,
  Unlock,
} from 'lucide-react';
import clsx from 'clsx';
import { Button } from '../../../components/common';
import { AnimatedNumber } from '../../../components/common/AnimatedNumber';
import { useDriverWallet } from '../../hooks/useDriverWallet';
import { SettleDebtModal } from './SettleDebtModal';

interface DriverWalletCardProps {
  driverId: string;
  driverName: string;
  embedded?: boolean;
}

const ENTRY_TYPE_LABELS: Record<string, string> = {
  trip_earning: 'Ganancia de viaje',
  trip_commission_debt: 'Comisión viaje efectivo',
  debt_settlement: 'Pago de deuda',
  cancellation_compensation: 'Compensación por cancelación',
  passenger_debt_settlement: 'Cobro deuda pasajero',
  corporate_trip_charge: 'Viaje corporativo',
  payout: 'Retiro acreditado',
  manual_adjustment: 'Ajuste manual',
  trip_refund: 'Reembolso de viaje',
  trip_chargeback: 'Contracargo',
};

const formatCurrency = (amount: number, currency = 'ARS') =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

export const DriverWalletCard: React.FC<DriverWalletCardProps> = ({
  driverId,
  driverName,
  embedded = false,
}) => {
  const { walletQuery, settleDebtMutation } = useDriverWallet(driverId);
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const wrapperClass = embedded
    ? 'p-5 flex flex-col gap-3.5'
    : 'tb-admin-card rounded-2xl p-5 flex flex-col gap-3.5';

  if (walletQuery.isLoading) {
    return (
      <div className={wrapperClass}>
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Billetera y saldo
        </p>
        <div className="flex items-center gap-2 py-2 text-xs text-gray-500 dark:text-gray-400">
          <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" />
          <span>Cargando billetera...</span>
        </div>
      </div>
    );
  }

  if (walletQuery.isError || !walletQuery.data) {
    return (
      <div className={wrapperClass}>
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Billetera y saldo
        </p>
        <div className="flex items-center justify-between gap-2 text-xs text-red-600 dark:text-red-400">
          <span>No pudimos cargar la billetera.</span>
          <button
            type="button"
            onClick={() => walletQuery.refetch()}
            className="font-semibold underline cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const {
    wallet,
    transactions,
    debt_events: debtEvents = [],
    debt_payments: debtPayments = [],
    pending_debt_payment: pendingDebtPayment = null,
  } = walletQuery.data;
  const balance = Number(wallet.balance);
  const debtLimit = Number(wallet.debt_limit);
  const debtAmount =
    wallet.debt_amount !== undefined
      ? Number(wallet.debt_amount)
      : balance < 0
        ? Math.abs(balance)
        : 0;
  const warningThreshold =
    wallet.debt_warning_threshold !== undefined ? Number(wallet.debt_warning_threshold) : debtLimit * 0.8;
  const debtUsagePercent =
    debtLimit > 0 ? Math.min(100, Math.round((debtAmount / debtLimit) * 100)) : 0;
  const isBlockedByDebt =
    Boolean(wallet.is_debt_blocked) || !wallet.can_accept_trips || wallet.is_cash_restricted;

  const isWarningLevel =
    !isBlockedByDebt &&
    debtAmount > 0 &&
    (debtUsagePercent >= 80 || (warningThreshold > 0 && debtAmount >= warningThreshold));
  const isMidLevel = !isBlockedByDebt && !isWarningLevel && debtUsagePercent >= 60;

  type DebtTimelineEntry = {
    id: string;
    kind: 'blocked' | 'unblocked' | 'warning' | 'mp_paid' | 'mp_pending';
    title: string;
    detail: string;
    createdAt: string;
  };

  const timelineEntries: DebtTimelineEntry[] = [
    ...debtEvents.map((ev): DebtTimelineEntry => {
      if (ev.action === 'blocked') {
        return {
          id: `ev-${ev.id}`,
          kind: 'blocked',
          title: 'Bloqueado automáticamente',
          detail: ev.reason || `Deuda ${formatCurrency(Number(ev.debt_amount), wallet.currency)} / ${formatCurrency(Number(ev.debt_limit), wallet.currency)}`,
          createdAt: ev.created_at,
        };
      }
      if (ev.action === 'unblocked') {
        return {
          id: `ev-${ev.id}`,
          kind: 'unblocked',
          title: ev.actor === 'webhook' || ev.actor === 'system' ? 'Desbloqueado automáticamente' : 'Desbloqueado por admin',
          detail: ev.reason || 'Cuenta rehabilitada para recibir viajes',
          createdAt: ev.created_at,
        };
      }
      if (ev.action === 'block_pending') {
        return {
          id: `ev-${ev.id}`,
          kind: 'warning',
          title: 'Bloqueo diferido (en viaje)',
          detail: ev.reason || 'Se pausará al finalizar el traslado activo',
          createdAt: ev.created_at,
        };
      }
      return {
        id: `ev-${ev.id}`,
        kind: 'warning',
        title: 'Alerta preventiva de mora',
        detail: ev.reason || `Alcanzó ${formatCurrency(Number(ev.debt_amount), wallet.currency)}`,
        createdAt: ev.created_at,
      };
    }),
    ...debtPayments
      .filter((pay) => pay.status === 'approved' || pay.status === 'pending')
      .map((pay): DebtTimelineEntry => ({
        id: `pay-${pay.id}`,
        kind: pay.status === 'approved' ? 'mp_paid' : 'mp_pending',
        title:
          pay.status === 'approved'
            ? 'Pago recibido vía Mercado Pago'
            : 'Link de Mercado Pago generado',
        detail: `${formatCurrency(Number(pay.amount), pay.currency)}${
          pay.provider_payment_id ? ` · MP #${pay.provider_payment_id}` : ''
        }`,
        createdAt: pay.paid_at ?? pay.created_at,
      })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  const statusConfig = isBlockedByDebt
    ? {
        label: 'Límite alcanzado',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      }
    : debtAmount > 0
      ? {
          label: 'Con deuda',
          dotClass: 'bg-amber-500 dark:bg-amber-400',
          textClass: 'text-amber-700 dark:text-amber-400',
        }
      : {
          label: 'Al día',
          dotClass: 'bg-emerald-500 dark:bg-emerald-400',
          textClass: 'text-emerald-700 dark:text-emerald-400',
        };

  const handleOpenSettleModal = () => {
    settleDebtMutation.reset();
    setSuccessMessage(null);
    setIsSettleModalOpen(true);
  };

  return (
    <>
      <div className={wrapperClass}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Billetera y saldo
          </h2>
          <span
            className={clsx(
              'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
              statusConfig.textClass,
            )}
          >
            <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', statusConfig.dotClass)} />
            {statusConfig.label}
          </span>
        </div>

        {/* Balance figure */}
        <div>
          <p
            className={clsx(
              'text-2xl font-bold tabular-nums tracking-tight',
              balance < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400',
            )}
          >
            {balance < 0 ? '-$' : '$'}
            <AnimatedNumber value={Math.abs(balance)} decimals={2} />
          </p>

          {debtLimit > 0 && (
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>Deuda acumulada</span>
                <span className="tabular-nums">
                  <strong className="text-gray-800 dark:text-white font-semibold">
                    {formatCurrency(debtAmount, wallet.currency)}
                  </strong>{' '}
                  / {formatCurrency(debtLimit, wallet.currency)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-white/10 overflow-hidden mt-2">
                <div
                  className={clsx(
                    'h-full rounded-full transition-all duration-300',
                    isBlockedByDebt || debtUsagePercent >= 100
                      ? 'bg-red-500'
                      : isWarningLevel || isMidLevel
                        ? 'bg-amber-500'
                        : 'bg-emerald-500',
                  )}
                  style={{ width: `${debtAmount > 0 ? Math.max(4, debtUsagePercent) : 0}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[10.5px] text-gray-400 dark:text-gray-500 tabular-nums">
                <span>{debtUsagePercent}% del límite</span>
                {warningThreshold > 0 && (
                  <span>Alerta: {formatCurrency(warningThreshold, wallet.currency)}</span>
                )}
              </div>
            </div>
          )}
        </div>

        {successMessage && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{successMessage}</span>
          </p>
        )}

        {isBlockedByDebt && (
          <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-3 text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Cuenta pausada por mora</span>
              <span className="text-[11px] opacity-90">
                Tope de deuda alcanzado. Se rehabilita automáticamente al acreditar el pago por Mercado Pago o presencial.
              </span>
            </div>
          </div>
        )}

        {pendingDebtPayment && (
          <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <CreditCard className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block">Link de Mercado Pago pendiente</span>
              <span className="text-[11px] opacity-90">
                {formatCurrency(Number(pendingDebtPayment.amount), wallet.currency)} · vence{' '}
                {format(new Date(pendingDebtPayment.expires_at), 'dd/MM HH:mm', { locale: es })}
              </span>
            </div>
          </div>
        )}

        {debtAmount > 0 ? (
          <Button
            variant="primary"
            fullWidth
            className="!rounded-full"
            leftIcon={<HandCoins className="w-4 h-4" />}
            onClick={handleOpenSettleModal}
          >
            Registrar pago de deuda
          </Button>
        ) : (
          !successMessage && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Sin deuda pendiente con la agencia.
            </p>
          )
        )}

        {timelineEntries.length > 0 && (
          <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Historial de mora y pagos MP
            </p>
            <ol className="space-y-2.5">
              {timelineEntries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-2.5 text-xs">
                  <span
                    className={clsx(
                      'mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0',
                      entry.kind === 'blocked' && 'bg-red-500/15 text-red-600 dark:text-red-400',
                      entry.kind === 'unblocked' &&
                        'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
                      entry.kind === 'mp_paid' &&
                        'bg-sky-500/15 text-sky-600 dark:text-sky-400',
                      (entry.kind === 'warning' || entry.kind === 'mp_pending') &&
                        'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                    )}
                  >
                    {entry.kind === 'blocked' && <Lock className="w-3 h-3" />}
                    {entry.kind === 'unblocked' && <Unlock className="w-3 h-3" />}
                    {entry.kind === 'mp_paid' && <CreditCard className="w-3 h-3" />}
                    {entry.kind === 'mp_pending' && <Clock className="w-3 h-3" />}
                    {entry.kind === 'warning' && <AlertTriangle className="w-3 h-3" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                        {entry.title}
                      </span>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 shrink-0 tabular-nums">
                        {format(new Date(entry.createdAt), 'dd/MM HH:mm', { locale: es })}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                      {entry.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {transactions.length > 0 && (
          <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
              Últimos movimientos
            </p>
            <div className="flex flex-col divide-y divide-gray-100 dark:divide-white/[0.06]">
              {transactions.slice(0, 4).map((tx) => {
                const txAmount = Number(tx.amount);
                const isPositive = txAmount >= 0;
                const label = ENTRY_TYPE_LABELS[tx.entry_type] || tx.entry_type;

                return (
                  <div key={tx.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={clsx(
                          'w-5 h-5 rounded-full flex items-center justify-center shrink-0',
                          isPositive
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-red-500/10 text-red-600 dark:text-red-400',
                        )}
                      >
                        {isPositive ? (
                          <ArrowDownLeft className="w-3 h-3" />
                        ) : (
                          <ArrowUpRight className="w-3 h-3" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">
                          {label}
                        </p>
                        <p className="text-[10.5px] text-gray-400 dark:text-gray-500 truncate">
                          {format(new Date(tx.created_at), 'dd/MM HH:mm', { locale: es })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={clsx(
                        'text-xs font-semibold shrink-0 tabular-nums',
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400',
                      )}
                    >
                      {isPositive ? '+' : '-'}
                      {formatCurrency(Math.abs(txAmount), tx.currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <SettleDebtModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        driverName={driverName}
        debtAmount={debtAmount}
        currency={wallet.currency}
        pendingDebtPayment={pendingDebtPayment}
        isSubmitting={settleDebtMutation.isPending}
        serverError={settleDebtMutation.error}
        onSubmit={(payload, idempotencyKey) => {
          settleDebtMutation.mutate(
            { payload, idempotencyKey },
            {
              onSuccess: () => {
                setIsSettleModalOpen(false);
                setSuccessMessage(
                  `Pago de ${formatCurrency(Number(payload.amount), wallet.currency)} registrado con éxito.`,
                );
              },
            },
          );
        }}
      />
    </>
  );
};
