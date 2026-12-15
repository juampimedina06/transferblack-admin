export const RED_ZONE_SHAPE_TYPES = ['polygon', 'circle'] as const;
export type RedZoneShapeType = (typeof RED_ZONE_SHAPE_TYPES)[number];

export const RED_ZONE_SEVERITIES = ['warning', 'high_risk', 'restricted'] as const;
export type RedZoneSeverity = (typeof RED_ZONE_SEVERITIES)[number];

export const RED_ZONE_POLICIES = [
  'warn_only',
  'require_confirmation',
  'surcharge',
  'block_pickup',
  'block_dropoff',
  'block_all',
] as const;
export type RedZonePolicy = (typeof RED_ZONE_POLICIES)[number];

export const RED_ZONE_SURCHARGE_TYPES = ['fixed', 'percentage'] as const;
export type RedZoneSurchargeType = (typeof RED_ZONE_SURCHARGE_TYPES)[number];

export const RED_ZONE_SOURCES = ['admin', 'community_promoted'] as const;
export type RedZoneSource = (typeof RED_ZONE_SOURCES)[number];

export const DANGER_REPORT_CATEGORIES = [
  'robbery_assault',
  'unsafe_area',
  'road_block',
  'suspicious_activity',
  'other',
] as const;
export type DangerReportCategory = (typeof DANGER_REPORT_CATEGORIES)[number];

export const DANGER_REPORT_STATUSES = [
  'active',
  'expired',
  'dismissed',
  'promoted',
] as const;
export type DangerReportStatus = (typeof DANGER_REPORT_STATUSES)[number];

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface RedZoneTimeWindow {
  startHour: number;
  endHour: number;
}

export interface RedZone {
  id: string;
  name: string;
  description: string | null;
  shapeType: RedZoneShapeType;
  polygonCoords: LatLngPoint[] | null;
  centerLat: number | null;
  centerLng: number | null;
  radiusMeters: number | null;
  bboxMinLat: number;
  bboxMaxLat: number;
  bboxMinLng: number;
  bboxMaxLng: number;
  severity: RedZoneSeverity;
  policy: RedZonePolicy;
  surchargeType: RedZoneSurchargeType | null;
  surchargeValue: number | null;
  isActive: boolean;
  source: RedZoneSource;
  activeTimeWindow: RedZoneTimeWindow | null;
  expiresAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRedZonePayload {
  name: string;
  description?: string | null;
  shapeType: RedZoneShapeType;
  polygonCoords?: LatLngPoint[] | null;
  centerLat?: number | null;
  centerLng?: number | null;
  radiusMeters?: number | null;
  severity: RedZoneSeverity;
  policy: RedZonePolicy;
  surchargeType?: RedZoneSurchargeType | null;
  surchargeValue?: number | null;
  isActive?: boolean;
  source?: RedZoneSource;
  activeTimeWindow?: RedZoneTimeWindow | null;
  expiresAt?: string | null;
}

export type UpdateRedZonePayload = Partial<CreateRedZonePayload>;

export interface ListRedZonesFilters {
  isActive?: boolean;
  source?: RedZoneSource;
  severity?: RedZoneSeverity;
  policy?: RedZonePolicy;
  search?: string;
}

export interface DriverDangerReport {
  id: string;
  driverId: string;
  tripId: string;
  clusterId: string;
  category: DangerReportCategory;
  lat: number;
  lng: number;
  radiusMeters: number;
  comment: string | null;
  status: DangerReportStatus;
  promotedRedZoneId: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface CommunityDangerCluster {
  clusterId: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  dominantCategory: DangerReportCategory;
  reportCount: number;
  expiresAt: string;
  lastReportedAt: string;
  latestComment: string | null;
}

export interface AdminDangerReportsResponse {
  reports: DriverDangerReport[];
  clusters: CommunityDangerCluster[];
}

export interface PromoteDangerReportPayload {
  name?: string;
  description?: string | null;
  severity: RedZoneSeverity;
  policy: RedZonePolicy;
  radiusMeters?: number;
  surchargeType?: RedZoneSurchargeType | null;
  surchargeValue?: number | null;
  activeTimeWindow?: RedZoneTimeWindow | null;
  expiresAt?: string | null;
}

export interface PromoteDangerReportResponse {
  redZone: RedZone;
  promotedReportsCount: number;
  clusterId: string;
}

export interface DismissDangerReportResponse {
  dismissedCount: number;
  clusterId: string;
}

export const RED_ZONE_SEVERITY_META: Record<
  RedZoneSeverity,
  { label: string; color: string; fillOpacity: number; textClass: string; dotClass: string }
> = {
  warning: {
    label: 'Precaución',
    color: '#EAB308',
    fillOpacity: 0.24,
    textClass: 'text-amber-700 dark:text-amber-400',
    dotClass: 'bg-amber-400',
  },
  high_risk: {
    label: 'Alto riesgo',
    color: '#F97316',
    fillOpacity: 0.28,
    textClass: 'text-orange-700 dark:text-orange-400',
    dotClass: 'bg-orange-500',
  },
  restricted: {
    label: 'Restringida',
    color: '#EF4444',
    fillOpacity: 0.34,
    textClass: 'text-red-700 dark:text-red-400',
    dotClass: 'bg-red-500',
  },
};

export const RED_ZONE_POLICY_LABELS: Record<RedZonePolicy, string> = {
  warn_only: 'Solo alerta visual',
  require_confirmation: 'Requiere confirmación',
  surcharge: 'Aplicar recargo',
  block_pickup: 'Bloquear origen (recogida)',
  block_dropoff: 'Bloquear destino',
  block_all: 'Bloqueo total de despacho',
};

export const DANGER_REPORT_CATEGORY_LABELS: Record<DangerReportCategory, string> = {
  robbery_assault: 'Robo / Asalto',
  unsafe_area: 'Zona insegura',
  road_block: 'Corte / Bloqueo vial',
  suspicious_activity: 'Actividad sospechosa',
  other: 'Otro incidente',
};
