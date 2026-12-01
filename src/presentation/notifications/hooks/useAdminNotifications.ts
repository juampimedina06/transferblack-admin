import { useEffect, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  OPERATIONAL_ALERT_COPY,
  PRIORITY_RANK,
  type AdminNotification,
  type AdminSosEvent,
  type NotificationSoundLevel,
  type OperationalAlertItem,
  type OperationalAlertType,
} from '../../../core/notifications/notifications.types';
import {
  getOpenOperationalAlerts,
  resolveOperationalAlert,
} from '../../../core/notifications/operationalAlerts.api';
import { disconnectAdminSocket, getAdminSocket } from '../../../core/notifications/adminSocket';
import {
  bindAudioUnlock,
  playNotificationSound,
  showBrowserDesktopNotification,
} from '../../../core/notifications/notificationSound';
import { useAuthStore } from '../../auth/store/useAuthStore';
import { useDrivers } from '../../drivers/hooks/useDrivers';
import { usePayouts } from '../../payouts/hooks/usePayouts';
import { useRefundClaims } from '../../refundClaims/hooks/useRefundClaims';
import { useNotificationsStore } from '../store/useNotificationsStore';

function mapOperationalAlertToNotification(alert: OperationalAlertItem): AdminNotification {
  const knownType = alert.type as OperationalAlertType;
  const copy = OPERATIONAL_ALERT_COPY[knownType];
  const isCritical = alert.severity === 'critical';

  const tripCode =
    typeof alert.details?.public_code === 'string'
      ? `Viaje ${alert.details.public_code}`
      : typeof alert.details?.trip_code === 'string'
        ? `Viaje ${alert.details.trip_code}`
        : null;

  const baseDesc = copy?.fallbackDescription ?? 'Alerta operativa pendiente de revisión.';
  const description = tripCode ? `${tripCode} · ${baseDesc}` : baseDesc;

  return {
    id: `alert:${alert.id}`,
    priority: isCritical ? 'P1' : 'P2',
    category: 'operations',
    kind: copy?.kind ?? 'trip',
    badgeLabel: copy?.badgeLabel ?? 'Operación',
    title: copy?.title ?? `Alerta operativa (${alert.type})`,
    description,
    createdAt: alert.detected_at,
    route: copy ? copy.route(alert.trip_id) : '/viajes',
    resolvableAlertId: alert.id,
    soundLevel: isCritical ? 'critical' : 'info',
  };
}

function mapSosToNotification(sos: AdminSosEvent): AdminNotification {
  return {
    id: `sos:${sos.id}`,
    priority: 'P0',
    category: 'sos',
    kind: 'sos',
    badgeLabel: 'Emergencia SOS',
    title: 'EMERGENCIA SOS ACTIVADA',
    description: `Conductor alertó SOS (${sos.lat.toFixed(4)}, ${sos.lng.toFixed(4)}). Requiere atención inmediata.`,
    createdAt: sos.receivedAt,
    route: sos.tripId ? `/viajes?tripId=${sos.tripId}` : '/mapa',
    sosEventId: sos.id,
    soundLevel: 'sos',
  };
}

function pickHighestSoundLevel(items: AdminNotification[]): NotificationSoundLevel {
  if (items.some((i) => i.soundLevel === 'sos')) return 'sos';
  if (items.some((i) => i.soundLevel === 'critical')) return 'critical';
  return 'info';
}

export function useAdminNotifications() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const readIds = useNotificationsStore((state) => state.readIds);
  const muted = useNotificationsStore((state) => state.muted);
  const desktopEnabled = useNotificationsStore((state) => state.desktopEnabled);
  const activeSosAlerts = useNotificationsStore((state) => state.activeSosAlerts);
  const addSosAlert = useNotificationsStore((state) => state.addSosAlert);
  const triggerBellPulse = useNotificationsStore((state) => state.triggerBellPulse);

  // Desbloquea AudioContext al primer gesto del operador
  useEffect(() => {
    bindAudioUnlock();
  }, []);

  // Conexión Socket.IO para eventos instantáneos (admin:sos y futuros eventos Fase 2)
  useEffect(() => {
    if (!isAuthenticated) {
      disconnectAdminSocket();
      return;
    }

    const socket = getAdminSocket();
    if (!socket) return;

    const handleSos = (payload: AdminSosEvent) => {
      if (!payload?.id) return;
      addSosAlert(payload);
      const state = useNotificationsStore.getState();
      if (!state.muted) {
        void playNotificationSound('sos', 0.35);
      }
      if (state.desktopEnabled) {
        showBrowserDesktopNotification(
          'EMERGENCIA SOS · Transfer Black',
          `Un conductor activó el botón SOS (${payload.lat.toFixed(4)}, ${payload.lng.toFixed(4)}).`,
        );
      }
    };

    const handleLiveAlertRefresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-operational-alerts'] });
      void queryClient.invalidateQueries({ queryKey: ['scheduled-trips-alerts'] });
    };

    const handleLiveQueueRefresh = () => {
      void queryClient.invalidateQueries({ queryKey: ['drivers'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-payouts'] });
      void queryClient.invalidateQueries({ queryKey: ['refund-claims'] });
    };

    socket.on('admin:sos', handleSos);
    socket.on('admin:alert:created', handleLiveAlertRefresh);
    socket.on('admin:queue:updated', handleLiveQueueRefresh);

    return () => {
      socket.off('admin:sos', handleSos);
      socket.off('admin:alert:created', handleLiveAlertRefresh);
      socket.off('admin:queue:updated', handleLiveQueueRefresh);
    };
  }, [isAuthenticated, addSosAlert, queryClient]);

  // Repetición de alarma SOS cada 8s mientras haya un SOS activo sin reconocer y no esté silenciado
  useEffect(() => {
    if (activeSosAlerts.length === 0 || muted) return;
    const interval = window.setInterval(() => {
      void playNotificationSound('sos', 0.32);
    }, 8000);
    return () => window.clearInterval(interval);
  }, [activeSosAlerts.length, muted]);

  // 1. Alertas operativas abiertas (los 8 tipos del backend)
  const alertsQuery = useQuery({
    queryKey: ['admin-operational-alerts'],
    queryFn: ({ signal }) => getOpenOperationalAlerts(30, signal),
    enabled: isAuthenticated,
    staleTime: 1000 * 15,
    refetchInterval: 20000,
  });

  // 2. Colas operativas existentes (reutilizando hooks del panel)
  const driversQuery = useDrivers({ page: 1, limit: 5, status: 'pending' });
  const payoutsQuery = usePayouts({ page: 1, limit: 5, status: 'requested' });
  const refundClaimsQuery = useRefundClaims({ status: 'pending', page: 1, limit: 5 });

  // Agregación unificada y ordenada por prioridad + fecha
  const notifications = useMemo<AdminNotification[]>(() => {
    const items: AdminNotification[] = [];

    for (const sos of activeSosAlerts) {
      items.push(mapSosToNotification(sos));
    }

    for (const alert of alertsQuery.data?.alerts ?? []) {
      items.push(mapOperationalAlertToNotification(alert));
    }

    for (const claim of refundClaimsQuery.data?.claims ?? []) {
      const passengerName = claim.passenger
        ? `${claim.passenger.firstName} ${claim.passenger.lastName}`.trim()
        : `Viaje ${claim.tripPublicCode}`;
      const amount = Number(claim.pendingAmount ?? claim.claimAmount ?? claim.amount ?? 0);
      items.push({
        id: `refund:${claim.paymentId}`,
        priority: 'P2',
        category: 'queues',
        kind: 'refund',
        badgeLabel: 'Reembolso',
        title: 'Reclamo de reembolso pendiente',
        description: `${passengerName} · $${amount.toLocaleString('es-AR')}`,
        createdAt: claim.cancelledAt || new Date().toISOString(),
        route: '/reclamos-reembolso',
        soundLevel: 'info',
      });
    }

    for (const payout of payoutsQuery.data?.payouts ?? []) {
      const amount = Number(payout.net_amount ?? payout.amount ?? 0);
      items.push({
        id: `payout:${payout.id}`,
        priority: 'P2',
        category: 'queues',
        kind: 'payout',
        badgeLabel: 'Retiro',
        title: 'Nueva solicitud de retiro',
        description: `${payout.account_holder_name || 'Conductor'} · $${amount.toLocaleString('es-AR')}`,
        createdAt: payout.requested_at || payout.created_at || new Date().toISOString(),
        route: '/retiros?status=pending',
        soundLevel: 'info',
      });
    }

    for (const driver of driversQuery.data?.data ?? []) {
      items.push({
        id: `driver:${driver.id}`,
        priority: 'P3',
        category: 'queues',
        kind: 'driver',
        badgeLabel: 'Postulación',
        title: 'Postulación de conductor pendiente',
        description: `${driver.fullName || 'Nuevo postulante'} espera revisión de legajo.`,
        createdAt: driver.createdAt,
        route: `/conductores/${driver.id}`,
        soundLevel: 'info',
      });
    }

    return items.sort((a, b) => {
      const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (rankDiff !== 0) return rankDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    activeSosAlerts,
    alertsQuery.data?.alerts,
    refundClaimsQuery.data?.claims,
    payoutsQuery.data?.payouts,
    driversQuery.data?.data,
  ]);

  // Detección de IDs nuevos sin sonar en la carga inicial (anti-spam)
  const seenIdsRef = useRef<Set<string> | null>(null);
  const initialQueriesSettled =
    !alertsQuery.isLoading && !payoutsQuery.isLoading && !refundClaimsQuery.isLoading;

  useEffect(() => {
    if (!initialQueriesSettled) return;

    const currentIds = new Set(notifications.map((n) => n.id));
    if (seenIdsRef.current === null) {
      seenIdsRef.current = currentIds;
      return;
    }

    const brandNew = notifications.filter(
      (n) => !seenIdsRef.current!.has(n.id) && n.priority !== 'P0', // P0 ya sonó en el handler del socket
    );

    seenIdsRef.current = currentIds;

    if (brandNew.length > 0) {
      triggerBellPulse();
      if (!muted) {
        void playNotificationSound(pickHighestSoundLevel(brandNew));
      }
      if (desktopEnabled) {
        const top = brandNew[0];
        showBrowserDesktopNotification(`Transfer Black · ${top.title}`, top.description);
      }
    }
  }, [notifications, initialQueriesSettled, muted, desktopEnabled, triggerBellPulse]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !readSet.has(n.id) || n.priority === 'P0'),
    [notifications, readSet],
  );

  const hasCriticalUnread = useMemo(
    () => unreadNotifications.some((n) => n.priority === 'P0' || n.priority === 'P1'),
    [unreadNotifications],
  );

  const resolveMutation = useMutation({
    mutationFn: ({ alertId, note }: { alertId: string; note: string }) =>
      resolveOperationalAlert(alertId, note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-operational-alerts'] });
      void queryClient.invalidateQueries({ queryKey: ['scheduled-trips-alerts'] });
    },
  });

  return {
    notifications,
    unreadCount: unreadNotifications.length,
    hasCriticalUnread,
    activeSosAlerts,
    readSet,
    isLoading: alertsQuery.isLoading,
    resolveAlert: resolveMutation.mutateAsync,
    isResolving: resolveMutation.isPending,
  };
}
