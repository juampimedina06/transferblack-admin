export type NotificationPriority = 'P0' | 'P1' | 'P2' | 'P3';

export type NotificationCategory = 'sos' | 'operations' | 'queues';

export type NotificationFilterTab = 'all' | 'critical' | 'operations' | 'queues';

export type NotificationSoundLevel = 'sos' | 'critical' | 'info';

export type NotificationKind =
  | 'sos'
  | 'gps'
  | 'scheduled'
  | 'payment'
  | 'refund'
  | 'trip'
  | 'payout'
  | 'driver';

export const OPERATIONAL_ALERT_TYPES = [
  'trip_search_timeout',
  'active_trip_gps_stale',
  'consecutive_cancellations',
  'scheduled_trip_driver_unavailable',
  'scheduled_trip_unpaid',
  'scheduled_trip_unaccepted',
  'scheduled_trip_duplicate_payment',
  'scheduled_trip_cancelled_refund_due',
  'trip_toll_price_unknown',
] as const;

export type OperationalAlertType = (typeof OPERATIONAL_ALERT_TYPES)[number];

export interface OperationalAlertItem {
  id: string;
  type: string;
  severity: 'warning' | 'critical';
  status: 'open' | 'resolved';
  trip_id: string | null;
  actor_user_id: string | null;
  actor_type: string | null;
  details: Record<string, unknown>;
  detected_at: string;
  resolved_at: string | null;
}

export interface AdminSosDriverInfo {
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
}

export interface AdminSosEvent {
  id: string;
  driverId: string | null;
  tripId: string | null;
  clientEventId?: string;
  lat: number | null;
  lng: number | null;
  accuracyMeters?: number | null;
  clientTimestamp?: string;
  receivedAt: string;
  status: string;
  raisedBy?: 'driver' | 'passenger';
  tripExists?: boolean;
  driver?: AdminSosDriverInfo | null;
}

export interface AdminNotification {
  id: string;
  priority: NotificationPriority;
  category: NotificationCategory;
  kind: NotificationKind;
  badgeLabel: string;
  title: string;
  description: string;
  createdAt: string;
  route: string;
  resolvableAlertId?: string;
  sosEventId?: string;
  soundLevel: NotificationSoundLevel;
}

export const OPERATIONAL_ALERT_COPY: Record<
  OperationalAlertType,
  {
    kind: NotificationKind;
    badgeLabel: string;
    title: string;
    fallbackDescription: string;
    route: (tripId: string | null) => string;
  }
> = {
  active_trip_gps_stale: {
    kind: 'gps',
    badgeLabel: 'GPS',
    title: 'Viaje en curso sin señal GPS',
    fallbackDescription: 'El conductor dejó de reportar ubicación durante un viaje activo.',
    route: (tripId) => (tripId ? `/viajes?tripId=${tripId}` : '/mapa'),
  },
  scheduled_trip_unaccepted: {
    kind: 'scheduled',
    badgeLabel: 'Reservado',
    title: 'Viaje reservado sin chofer',
    fallbackDescription: 'Ningún conductor aceptó la reserva cerca de la hora de retiro.',
    route: (tripId) => (tripId ? `/viajes-reservados?tripId=${tripId}` : '/viajes-reservados'),
  },
  scheduled_trip_unpaid: {
    kind: 'payment',
    badgeLabel: 'Cobro',
    title: 'Viaje reservado sin cobrar',
    fallbackDescription: 'Llegó la hora de activación y el pago todavía no fue confirmado.',
    route: (tripId) => (tripId ? `/viajes-reservados?tripId=${tripId}` : '/viajes-reservados'),
  },
  scheduled_trip_duplicate_payment: {
    kind: 'payment',
    badgeLabel: 'Cobro duplicado',
    title: 'Cobro duplicado en Mercado Pago',
    fallbackDescription: 'Se registró un pago duplicado en un viaje reservado; requiere reembolso manual.',
    route: () => '/reclamos-reembolso',
  },
  scheduled_trip_cancelled_refund_due: {
    kind: 'refund',
    badgeLabel: 'Reembolso',
    title: 'Reservado cancelado: reembolso pendiente',
    fallbackDescription: 'El viaje prepago fue cancelado y queda pendiente la devolución manual.',
    route: () => '/reclamos-reembolso',
  },
  trip_search_timeout: {
    kind: 'trip',
    badgeLabel: 'Despacho',
    title: 'Viaje estancado buscando chofer',
    fallbackDescription: 'Un pedido inmediato lleva demasiado tiempo sin conductor asignado.',
    route: (tripId) => (tripId ? `/viajes?tripId=${tripId}` : '/viajes'),
  },
  scheduled_trip_driver_unavailable: {
    kind: 'scheduled',
    badgeLabel: 'Reservado',
    title: 'Chofer reservado no disponible',
    fallbackDescription: 'El viaje pasó a búsqueda automática porque el chofer asignado no está disponible.',
    route: (tripId) => (tripId ? `/viajes-reservados?tripId=${tripId}` : '/viajes-reservados'),
  },
  consecutive_cancellations: {
    kind: 'trip',
    badgeLabel: 'Cancelaciones',
    title: 'Cancelaciones consecutivas detectadas',
    fallbackDescription: 'Un actor encadenó varias cancelaciones seguidas y requiere revisión.',
    route: (tripId) => (tripId ? `/viajes?tripId=${tripId}` : '/viajes'),
  },
  trip_toll_price_unknown: {
    kind: 'payment',
    badgeLabel: 'Peaje sin tarifa',
    title: 'Peaje en ruta sin tarifa cargada',
    fallbackDescription:
      'Google detectó un peaje sin precio en ARS y no había una cabina coincidente cargada.',
    route: (tripId) => (tripId ? `/viajes?tripId=${tripId}` : '/cabinas-peaje'),
  },
};

export const PRIORITY_RANK: Record<NotificationPriority, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
};
