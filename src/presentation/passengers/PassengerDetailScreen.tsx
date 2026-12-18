import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { format, differenceInYears } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crown,
  DollarSign,
  Flag,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Ticket,
  XCircle,
} from 'lucide-react';
import { usePassengerDetail } from './hooks/usePassengerDetail';
import { SuspendPassengerModal } from './components/SuspendPassengerModal';
import { useUpdatePassengerStatus } from './hooks/useUpdatePassengerStatus';
import { PassengerStatusBadge } from './components/PassengerStatusBadge';
import { PassengerLoyaltyTierLabel } from './components/PassengerLoyaltyTierLabel';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { Badge, Button, Card, CardHeader, CardTitle } from '../components/common';
import {
  getPassengerPendingCancellationDebt,
  getPassengerReportCount,
  normalizePassengerSuspension,
  type PassengerLoyaltyTier,
} from '../../core/passengers/interfaces/passenger.interface';

const TIER_THRESHOLDS: Record<PassengerLoyaltyTier, number> = {
  BRONZE: 0,
  SILVER: 5,
  GOLD: 15,
  BLACK: 30,
};

const TIER_NAMES: Record<PassengerLoyaltyTier, string> = {
  BRONZE: 'Bronce',
  SILVER: 'Plata',
  GOLD: 'Oro',
  BLACK: 'Black',
};

const formatCurrency = (amount?: number | null) => {
  if (amount == null) return '-';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
};

const getInitials = (fullName?: string, email?: string) => {
  const source = (fullName || email || 'US').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.substring(0, 2).toUpperCase();
};

export const PassengerDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, isError } = usePassengerDetail(id || '');
  const statusMutation = useUpdatePassengerStatus(id || '');
  const [isSuspendOpen, setIsSuspendOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="w-full px-4 py-6 flex flex-col gap-4 animate-pulse">
        <div className="h-5 w-40 bg-gray-200 dark:bg-white/10 rounded" />
        <div className="h-44 w-full bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-24 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-xl" />
          <div className="h-24 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-xl" />
          <div className="h-24 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-xl" />
        </div>
        <div className="h-60 w-full bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="w-full flex flex-col items-center justify-center min-h-[400px] px-4 text-center">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Error al cargar el detalle del pasajero
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-md">
          No pudimos obtener la información del usuario. Verificá que el backend tenga disponible el endpoint <code>/admin/passengers/:id</code>.
        </p>
        <button
          type="button"
          onClick={() => navigate('/pasajeros')}
          className="mt-4 text-sm font-semibold text-champagne-gold hover:underline cursor-pointer"
        >
          Volver al listado de pasajeros
        </button>
      </div>
    );
  }

  const { profile, stats, loyalty, recentTrips = [] } = data;
  const displayName = profile?.fullName || data.email || 'Pasajero';

  const currentTier: PassengerLoyaltyTier = loyalty?.tier ?? 'BRONZE';
  const tripsInWindow = loyalty?.tripsInWindow ?? stats?.tripsLast90Days ?? 0;
  const nextTier = loyalty?.nextTier ?? null;
  const nextTierTarget = nextTier ? TIER_THRESHOLDS[nextTier] : TIER_THRESHOLDS.BLACK;
  const currentTierFloor = TIER_THRESHOLDS[currentTier];
  const progressPercent = nextTier
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((tripsInWindow - currentTierFloor) /
              Math.max(1, nextTierTarget - currentTierFloor)) *
              100,
          ),
        ),
      )
    : 100;

  const reportCount = getPassengerReportCount(data);
  const pendingCancellationDebt = getPassengerPendingCancellationDebt(data);
  const suspension = normalizePassengerSuspension(data.suspension);
  const isBlocked = data.status === 'blocked';
  const canChangeStatus = data.status === 'active' || isBlocked;

  const handleReactivate = () => {
    if (!window.confirm(`¿Reactivar la cuenta de ${displayName}?`)) return;
    statusMutation.mutate({ status: 'active' });
  };

  const cancellationRate = stats?.cancellationRatePercent ?? 0;
  const isHighCancellation = cancellationRate >= 25;

  return (
    <div className="w-full px-4 py-6 flex flex-col gap-5">
      <button
        type="button"
        onClick={() => navigate('/pasajeros')}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:text-white/70 dark:hover:text-white transition-colors w-max cursor-pointer"
      >
        <ArrowLeft size={16} /> Volver a pasajeros
      </button>

      {/* Profile Header */}
      <div className="tb-admin-card rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center gap-6 transition-colors">
        {profile?.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={displayName}
            loading="lazy"
            width={80}
            height={80}
            className="w-20 h-20 rounded-xl object-cover border border-gray-200 dark:border-white/10 shrink-0"
          />
        ) : (
          <div className="w-20 h-20 bg-[#F3E8C1] dark:bg-champagne-gold rounded-xl flex items-center justify-center text-[#9A7D3A] dark:text-obsidian text-2xl font-bold uppercase shrink-0">
            {getInitials(profile?.fullName, data.email ?? undefined)}
          </div>
        )}

        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white truncate">
              {displayName}
            </h1>
            <PassengerStatusBadge status={data.status} />
            <PassengerLoyaltyTierLabel tier={currentTier} />
            <Badge variant={reportCount > 0 ? 'warning' : 'default'}>
              <Flag className="w-3 h-3" /> {reportCount}{' '}
              {reportCount === 1 ? 'reporte de género' : 'reportes de género'}
            </Badge>
            {data.emailVerifiedAt ? (
              <Badge variant="success">
                <CheckCircle2 className="w-3 h-3" /> Email verificado
              </Badge>
            ) : (
              <Badge variant="warning">
                <Clock className="w-3 h-3" /> Email sin verificar
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-6 mt-2">
            <div>
              <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5 flex items-center gap-1">
                <Mail className="w-3 h-3" /> Correo electrónico
              </p>
              <p className="text-gray-800 dark:text-white/90 text-[13px] break-all">
                {data.email}
              </p>
            </div>

            <div>
              <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5 flex items-center gap-1">
                <Phone className="w-3 h-3" /> Teléfono
              </p>
              <p className="text-gray-800 dark:text-white/90 text-[13px]">
                {profile?.phoneE164 || '-'}
              </p>
            </div>

            <div>
              <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">
                Documento
              </p>
              <p className="text-gray-800 dark:text-white/90 text-[13px]">
                {profile?.documentNumber
                  ? `${profile.documentType ? `${profile.documentType} ` : ''}${profile.documentNumber}`
                  : '-'}
              </p>
            </div>

            <div>
              <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">
                Fecha de nacimiento
              </p>
              <p className="text-gray-800 dark:text-white/90 text-[13px]">
                {profile?.birthDate
                  ? `${format(new Date(profile.birthDate), 'dd/MM/yyyy')} (${differenceInYears(
                      new Date(),
                      new Date(profile.birthDate),
                    )} años)`
                  : '-'}
              </p>
            </div>

            <div>
              <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Domicilio
              </p>
              <p className="text-gray-800 dark:text-white/90 text-[13px]">
                {profile?.addressText || '-'}
              </p>
            </div>

            <div>
              <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Registro / Último acceso
              </p>
              <p className="text-gray-800 dark:text-white/90 text-[13px]">
                {format(new Date(data.createdAt), 'dd/MM/yyyy', { locale: es })}
                {' • '}
                {data.lastLoginAt
                  ? format(new Date(data.lastLoginAt), 'dd/MM/yyyy HH:mm', { locale: es })
                  : 'Sin acceso'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Saldo pendiente por cancelaciones en efectivo */}
      {pendingCancellationDebt > 0 && (
        <div className="tb-admin-card rounded-2xl p-4 sm:p-5 border-amber-300/70 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                Saldo pendiente por cancelaciones
              </p>
              <p className="text-xs text-amber-800/90 dark:text-amber-200/90 mt-0.5 leading-relaxed">
                Deuda activa en ledger generada por cancelación en efectivo. Se compensará automáticamente en el próximo viaje del pasajero.
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Deuda pendiente
            </p>
            <p className="text-xl font-bold tabular-nums text-amber-900 dark:text-amber-200">
              $<AnimatedNumber value={pendingCancellationDebt} decimals={2} />
            </p>
          </div>
        </div>
      )}

      {/* Reportes de género y suspensión */}
      {(isBlocked || reportCount > 0 || canChangeStatus) && (
        <div
          className={`px-4 py-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isBlocked
              ? 'border-red-200 dark:border-red-500/35 bg-red-50/70 dark:bg-red-500/10'
              : reportCount > 0
                ? 'border-amber-200 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-500/10'
                : 'border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface'
          }`}
        >
          <div className="text-xs text-gray-700 dark:text-gray-300">
            {isBlocked ? (
              <>
                <p className="font-bold text-red-800 dark:text-red-300">Cuenta suspendida</p>
                <p className="mt-0.5">
                  {suspension?.suspendedAt
                    ? `Desde el ${format(new Date(suspension.suspendedAt), 'dd/MM/yyyy HH:mm', { locale: es })}`
                    : 'Sin fecha registrada'}
                  {suspension?.suspendedBy ? ` · por ${suspension.suspendedBy}` : ''}
                </p>
                <p className="mt-0.5">Motivo: {suspension?.reason || 'sin motivo registrado'}</p>
              </>
            ) : reportCount > 0 ? (
              <>
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  {reportCount === 1
                    ? 'Los choferes reportaron 1 vez que su género no coincide'
                    : `Los choferes reportaron ${reportCount} veces que su género no coincide`}
                </p>
                <Link
                  to={`/pasajeros/reportes-genero?passenger_id=${data.id}`}
                  className="mt-0.5 inline-block font-semibold text-champagne-gold hover:underline"
                >
                  Ver reportes
                </Link>
              </>
            ) : (
              <p>Podés suspender la cuenta si es necesario.</p>
            )}
          </div>

          {canChangeStatus &&
            (isBlocked ? (
              <Button
                type="button"
                variant="successOutline"
                size="sm"
                isLoading={statusMutation.isPending}
                onClick={handleReactivate}
              >
                Reactivar cuenta
              </Button>
            ) : (
              <Button
                type="button"
                variant="dangerOutline"
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() => setIsSuspendOpen(true)}
              >
                Suspender cuenta
              </Button>
            ))}
        </div>
      )}

      {isSuspendOpen && (
        <SuspendPassengerModal
          isOpen
          passengerName={displayName}
          isSubmitting={statusMutation.isPending}
          activeTrip={data.active_trip ?? null}
          onClose={() => setIsSuspendOpen(false)}
          onSubmit={(reason) =>
            statusMutation.mutate(
              { status: 'blocked', reason },
              { onSuccess: () => setIsSuspendOpen(false) },
            )
          }
        />
      )}

      {/* At-risk warning banner */}
      {loyalty?.isAtRisk && (
        <div className="px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-amber-900 dark:text-amber-300">
                Pasajero frecuente en riesgo de inactividad
              </p>
              <p className="text-amber-800/80 dark:text-amber-200/80 mt-0.5">
                Tiene {stats?.completedTrips ?? 0} viajes completados pero lleva más de 30 días sin viajar. Ideal para una campaña de reactivación con cupón.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Ticket className="w-3.5 h-3.5" />}
            onClick={() => navigate('/promociones')}
          >
            Ver promociones
          </Button>
        </div>
      )}

      {/* Loyalty Progress Card */}
      <Card className="!p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Programa de fidelidad (últimos 90 días)
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  Nivel {TIER_NAMES[currentTier]}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                  · {tripsInWindow} {tripsInWindow === 1 ? 'viaje' : 'viajes'} en 90d
                </span>
              </div>
            </div>
          </div>

          <div className="text-xs text-gray-600 dark:text-gray-300">
            {nextTier ? (
              <span>
                Faltan{' '}
                <strong className="text-gray-900 dark:text-champagne-gold tabular-nums">
                  {loyalty?.tripsToNextTier ?? 0}
                </strong>{' '}
                viajes para subir a <strong>{TIER_NAMES[nextTier]}</strong>
              </span>
            ) : (
              <span className="font-semibold text-amber-700 dark:text-champagne-gold">
                Nivel máximo alcanzado (Black)
              </span>
            )}
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-champagne-gold transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Viajes completados
              </p>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                <AnimatedNumber value={stats?.completedTrips ?? 0} />
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                {stats?.tripsLast30Days ?? 0} en últimos 30d · {stats?.totalTrips ?? 0} totales
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Gasto acumulado
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-champagne-gold mt-1 tabular-nums">
                <AnimatedNumber value={stats?.totalSpent ?? 0} prefix="$" />
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                Ticket prom.: {formatCurrency(stats?.avgTicket ?? 0)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-champagne-gold/15 text-champagne-gold flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Tasa de cancelación
              </p>
              <p
                className={`text-2xl font-bold mt-1 tabular-nums ${
                  isHighCancellation
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-gray-900 dark:text-white'
                }`}
              >
                <AnimatedNumber value={cancellationRate} decimals={1} suffix="%" />
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                {stats?.cancelledTrips ?? 0} cancelados
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                Cupones canjeados
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1 tabular-nums">
                <AnimatedNumber value={stats?.vouchersRedeemedCount ?? 0} />
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 tabular-nums">
                De {stats?.vouchersIssuedCount ?? 0} emitidos
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-platinum flex items-center justify-center shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Trips */}
      <Card>
        <CardHeader>
          <CardTitle>Viajes recientes</CardTitle>
          <Badge variant="default">
            <AnimatedNumber value={recentTrips.length} /> mostrados
          </Badge>
        </CardHeader>

        {recentTrips.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            Este pasajero todavía no registra viajes.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-dark-border text-[10.5px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Fecha</th>
                  <th className="py-2.5 px-4">Origen</th>
                  <th className="py-2.5 px-4">Destino</th>
                  <th className="py-2.5 px-4">Estado</th>
                  <th className="py-2.5 pl-4 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-dark-border text-[12.5px]">
                {recentTrips.map((trip) => (
                  <tr
                    key={trip.id}
                    className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3 pr-4 whitespace-nowrap text-gray-600 dark:text-gray-300">
                      {format(new Date(trip.createdAt), 'dd/MM/yyyy HH:mm', { locale: es })}
                    </td>
                    <td className="py-3 px-4 text-gray-900 dark:text-white max-w-xs truncate">
                      {trip.originAddress || '-'}
                    </td>
                    <td className="py-3 px-4 text-gray-900 dark:text-white max-w-xs truncate">
                      {trip.destinationAddress || '-'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge variant="default">{trip.status}</Badge>
                    </td>
                    <td className="py-3 pl-4 whitespace-nowrap text-right font-medium text-gray-900 dark:text-white">
                      {formatCurrency(trip.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default PassengerDetailScreen;
