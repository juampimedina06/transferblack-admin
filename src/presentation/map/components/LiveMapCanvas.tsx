import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map,
  AdvancedMarker,
  Marker,
  InfoWindow,
  useMap,
  useAdvancedMarkerRef,
  useMarkerRef,
} from '@vis.gl/react-google-maps';
import {
  Locate,
  Star,
  Phone,
  Car,
  Compass,
  Clock,
  Maximize2,
  Minimize2,
  Flame,
  MapPin,
  MessageCircle,
  IdCard,
  WifiOff,
  ShieldAlert,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { HeatLayer, type HeatPoint } from './HeatLayer';
import { RedZonesMapLayer } from './RedZonesMapLayer';
import { RedZoneGeometryEditor } from './RedZoneGeometryEditor';
import { getDemandHeatmap } from '../../../core/map/actions/getDemandHeatmap.action';
import { GoogleMapsProvider } from '../../shared/googleMaps/GoogleMapsProvider';
import { GOOGLE_MAPS_MAP_ID, supportsAdvancedMarkers } from '../../shared/googleMaps/googleMapsConfig';
import { GOOGLE_MAPS_DARK_STYLE } from '../../shared/googleMaps/googleMapsDarkStyle';
import type {
  DriverLocationFeature,
  DriverAvailabilityStatus,
  DriverConnectionStatus,
} from '../../../core/map/interfaces/live-map.interface';
import type {
  CommunityDangerCluster,
  LatLngPoint,
  RedZone,
  RedZoneSeverity,
  RedZoneShapeType,
} from '../../../core/redZones/interfaces/red-zone.interface';
import { TRIP_STATUS_LABELS } from '../../trips/tripStatusLabels';

// Coordenadas default de centro (Córdoba Capital)
const DEFAULT_CENTER = { lat: -31.4201, lng: -64.1834 };
const AIRPORT_COORDS = { lat: -31.3155, lng: -64.2084 };

/** Estados visuales en el mapa: disponible (verde), en viaje (dorado), sin conexión (rojo). */
type VisualDriverStatus = 'online' | 'in_trip' | 'reconnecting';

const STATUS_STYLE: Record<VisualDriverStatus, { color: string; glow: string; label: string }> = {
  online: { color: '#10B981', glow: 'rgba(16,185,129,0.55)', label: 'Disponible' },
  in_trip: { color: '#F59E0B', glow: 'rgba(245,158,11,0.55)', label: 'En viaje' },
  reconnecting: { color: '#EF4444', glow: 'rgba(239,68,68,0.55)', label: 'Sin conexión' },
};

function resolveVisualStatus(
  availabilityStatus: DriverAvailabilityStatus,
  connectionStatus?: DriverConnectionStatus,
): VisualDriverStatus {
  if (connectionStatus === 'reconnecting') return 'reconnecting';
  return availabilityStatus === 'in_trip' ? 'in_trip' : 'online';
}

function resolveStatusStyle(
  availabilityStatus: DriverAvailabilityStatus,
  connectionStatus?: DriverConnectionStatus,
) {
  const visual = resolveVisualStatus(availabilityStatus, connectionStatus);
  const base = STATUS_STYLE[visual];
  if (visual === 'reconnecting' && availabilityStatus === 'in_trip') {
    return { ...base, label: 'En viaje · Sin conexión' };
  }
  return base;
}

const CAR_PATH =
  'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.04 3H5.81l1.04-3zM19 17H5v-4.66l.12-.34h13.77l.11.34V17z';

/** Patente (o nombre) que se muestra pegada al marcador, para saber cual es cada uno sin abrirlo. */
function markerCaption(feature: DriverLocationFeature): string {
  const { vehicle, fullName } = feature.properties;
  return vehicle?.plate?.toUpperCase() || fullName.split(' ')[0] || '';
}

/**
 * Marcador con AdvancedMarker (Map ID presente): pin grande con halo que
 * late en el color del estado y la patente debajo.
 */
function CarMarkerContent({
  status,
  connectionStatus,
  caption,
}: {
  status: DriverAvailabilityStatus;
  connectionStatus?: DriverConnectionStatus;
  caption: string;
}) {
  const { color, glow } = resolveStatusStyle(status, connectionStatus);
  const isReconnecting = connectionStatus === 'reconnecting';

  return (
    <div className="group relative flex cursor-pointer flex-col items-center" style={{ transform: 'translateY(50%)' }}>
      {!isReconnecting && (
        <span
          className="pointer-events-none absolute top-0 h-12 w-12 animate-ping rounded-full opacity-60"
          style={{ backgroundColor: glow }}
        />
      )}
      <div
        className="relative flex h-12 w-12 items-center justify-center rounded-full border-[3px] bg-neutral-950 transition-transform duration-200 group-hover:scale-110"
        style={{ borderColor: color, boxShadow: `0 0 0 4px ${glow}, 0 0 22px 6px ${glow}` }}
      >
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill={color} xmlns="http://www.w3.org/2000/svg">
          <path d={CAR_PATH} />
          <circle cx="7.5" cy="14.5" r="1.5" fill="#ffffff" />
          <circle cx="16.5" cy="14.5" r="1.5" fill="#ffffff" />
        </svg>
      </div>
      {caption && (
        <span
          className="mt-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-white shadow-lg"
          style={{ backgroundColor: '#0a0a0a', borderColor: color }}
        >
          {caption}
        </span>
      )}
    </div>
  );
}

/**
 * Icono clasico (data URI) cuando no hay Map ID: el mismo pin grande, con el
 * halo animado en SVG (el marcador va con `optimized: false` para que la
 * animacion corra) y la patente como etiqueta del marcador.
 */
function buildClassicCarIcon(
  status: DriverAvailabilityStatus,
  connectionStatus?: DriverConnectionStatus,
): google.maps.Icon {
  const { color } = resolveStatusStyle(status, connectionStatus);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72">
    <circle cx="36" cy="36" r="22" fill="${color}" fill-opacity="0.35">
      <animate attributeName="r" values="22;34;22" dur="1.8s" repeatCount="indefinite" />
      <animate attributeName="fill-opacity" values="0.45;0;0.45" dur="1.8s" repeatCount="indefinite" />
    </circle>
    <circle cx="36" cy="36" r="24" fill="${color}" fill-opacity="0.25" />
    <circle cx="36" cy="36" r="19" fill="#0a0a0a" stroke="${color}" stroke-width="3.5" />
    <g transform="translate(22 22) scale(1.17)">
      <path d="${CAR_PATH}" fill="${color}" />
      <circle cx="7.5" cy="14.5" r="1.5" fill="#ffffff" />
      <circle cx="16.5" cy="14.5" r="1.5" fill="#ffffff" />
    </g>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: { width: 72, height: 72 } as google.maps.Size,
    anchor: { x: 36, y: 36 } as google.maps.Point,
    labelOrigin: { x: 36, y: 70 } as google.maps.Point,
  };
}

interface DriverPopupContentProps {
  feature: DriverLocationFeature;
  onSelectTrip?: (tripId: string) => void;
}

/** "hace 5 min", "hace 2 h", "hace 3 días". */
function timeAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return 'recién';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.round(hours / 24)} días`;
}

function tripStatusLabel(status: string | null): string {
  if (!status) return 'En curso';
  return (TRIP_STATUS_LABELS as Record<string, string>)[status] ?? status;
}

/** "45s", "1m 24s", "12m 05s". */
function formatElapsedDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min === 0) return `${sec}s`;
  return `${min}m ${String(sec).padStart(2, '0')}s`;
}

/** "03:45" para cuenta regresiva. */
function formatCountdownMmSs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function DriverPopupContent({ feature, onSelectTrip }: DriverPopupContentProps) {
  const navigate = useNavigate();
  const {
    driverId,
    avatarUrl,
    fullName,
    phone,
    ratingAverage,
    ratingCount,
    availabilityStatus,
    connectionStatus,
    disconnectedAt,
    offlineDeadlineAt,
    currentTripId,
    currentTripStatus,
    vehicle,
    lastLocationUpdateAt,
  } = feature.properties;
  const isReconnecting = connectionStatus === 'reconnecting';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!isReconnecting) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isReconnecting]);

  const { color, glow, label } = resolveStatusStyle(availabilityStatus, connectionStatus);
  const disconnectedMs = disconnectedAt
    ? new Date(disconnectedAt).getTime()
    : lastLocationUpdateAt
      ? new Date(lastLocationUpdateAt).getTime()
      : nowMs;
  const deadlineMs = offlineDeadlineAt ? new Date(offlineDeadlineAt).getTime() : null;
  const elapsedDisconnectedMs = Math.max(0, nowMs - disconnectedMs);
  const remainingMs = deadlineMs !== null ? Math.max(0, deadlineMs - nowMs) : null;
  const totalGraceMs =
    deadlineMs !== null && Number.isFinite(disconnectedMs) && deadlineMs > disconnectedMs
      ? deadlineMs - disconnectedMs
      : null;
  const remainingPercent =
    remainingMs !== null && totalGraceMs
      ? Math.min(100, Math.max(0, Math.round((remainingMs / totalGraceMs) * 100)))
      : 0;
  const initials = fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');
  const phoneDigits = phone?.replace(/\D/g, '') ?? '';

  return (
    <div className="w-[300px] overflow-hidden rounded-2xl font-montserrat border border-white/10 bg-neutral-950 text-white shadow-2xl">
      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />

      <div className="flex items-center gap-3 p-4 pb-3">
        <div className="relative shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="h-16 w-16 rounded-full border-[3px] object-cover"
              style={{ borderColor: color, boxShadow: `0 0 16px ${glow}` }}
            />
          ) : (
            <div
              className="flex h-16 w-16 items-center justify-center rounded-full border-[3px] bg-white/10 text-lg font-bold text-champagne-gold"
              style={{ borderColor: color, boxShadow: `0 0 16px ${glow}` }}
            >
              {initials}
            </div>
          )}
          <span
            className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-neutral-950"
            style={{ backgroundColor: color }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="truncate text-base font-bold leading-tight text-white">{fullName}</h4>
          <div className="mt-1 flex items-center gap-1 text-xs text-amber-400">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {ratingCount > 0 ? (
              <>
                <span className="font-semibold">{ratingAverage.toFixed(1)}</span>
                <span className="text-[11px] text-gray-400">({ratingCount} viajes)</span>
              </>
            ) : (
              <span className="text-[11px] text-gray-400">Sin calificaciones</span>
            )}
          </div>
          <span
            className="mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: `${color}26`, color }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </span>
        </div>
      </div>

      {isReconnecting && (
        <div className="mx-4 mb-2.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-300">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              Sin conexión hace {formatElapsedDuration(elapsedDisconnectedMs)}
            </span>
          </div>
          {remainingMs !== null && (
            <>
              <div className="flex items-center justify-between text-[11px] text-red-200/90 tabular-nums">
                <span>
                  {remainingMs > 0
                    ? availabilityStatus === 'in_trip'
                      ? 'Esperando reconexión en viaje'
                      : 'Se apaga automáticamente si no vuelve'
                    : 'Tiempo agotado · pasando a desconectado...'}
                </span>
                {remainingMs > 0 && (
                  <span className="font-mono font-bold text-red-200 shrink-0 ml-2">
                    {formatCountdownMmSs(remainingMs)}
                  </span>
                )}
              </div>
              {totalGraceMs && remainingMs > 0 && (
                <div className="h-1.5 w-full rounded-full bg-red-950/70 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-red-400 transition-all duration-1000"
                    style={{ width: `${remainingPercent}%` }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {vehicle && (
        <div className="mx-4 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2 text-sm text-gray-200">
            <Car className="h-4 w-4 shrink-0 text-gray-400" />
            <span className="truncate">
              {vehicle.brand} {vehicle.model}
            </span>
          </div>
          <span className="shrink-0 rounded-md border-2 border-neutral-300 bg-white px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-neutral-900">
            {vehicle.plate.toUpperCase()}
          </span>
        </div>
      )}

      {currentTripId && (
        <div className="mx-4 mt-2 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
          <div className="text-xs">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">Viaje actual</span>
            <span className="font-semibold text-amber-200">{tripStatusLabel(currentTripStatus)}</span>
          </div>
          {onSelectTrip && (
            <button
              type="button"
              onClick={() => onSelectTrip(currentTripId)}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-neutral-950 transition-colors hover:bg-amber-400"
            >
              Ver viaje
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 p-4 pt-3">
        {phoneDigits ? (
          <>
            <a
              href={`https://wa.me/${phoneDigits}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </a>
            <a
              href={`tel:${phone}`}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2 py-2 text-xs font-semibold text-gray-200 transition-colors hover:bg-white/10"
            >
              <Phone className="h-3.5 w-3.5" /> Llamar
            </a>
          </>
        ) : (
          <span className="col-span-2 flex items-center justify-center rounded-lg border border-white/10 px-2 py-2 text-xs text-gray-500">
            Sin teléfono
          </span>
        )}
        <button
          type="button"
          onClick={() => navigate(`/conductores/${driverId}`)}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-champagne-gold px-2 py-2 text-xs font-bold text-neutral-950 transition-colors hover:brightness-110"
        >
          <IdCard className="h-3.5 w-3.5" /> Legajo
        </button>
      </div>

      <div className="flex items-center gap-1.5 border-t border-white/10 px-4 py-2 text-[11px] text-gray-500">
        <Clock className="h-3 w-3" />
        {lastLocationUpdateAt ? `Última ubicación ${timeAgo(lastLocationUpdateAt)}` : 'Sin ubicación reciente'}
      </div>
    </div>
  );
}

interface DriverMarkerProps {
  feature: DriverLocationFeature;
  onSelectTrip?: (tripId: string) => void;
}

/** Marcador con AdvancedMarker (Map ID presente). */
const AdvancedDriverMarker: React.FC<DriverMarkerProps> = React.memo(({ feature, onSelectTrip }) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [lng, lat] = feature.geometry.coordinates;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat, lng }}
        zIndex={
          infoOpen
            ? 1000
            : feature.properties.connectionStatus === 'reconnecting'
              ? 25
              : feature.properties.availabilityStatus === 'in_trip'
                ? 20
                : 10
        }
        onClick={() => setInfoOpen((open) => !open)}
      >
        <CarMarkerContent
          status={feature.properties.availabilityStatus}
          connectionStatus={feature.properties.connectionStatus}
          caption={markerCaption(feature)}
        />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} headerDisabled className="tb-driver-info" onCloseClick={() => setInfoOpen(false)}>
          <DriverPopupContent feature={feature} onSelectTrip={onSelectTrip} />
        </InfoWindow>
      )}
    </>
  );
});
AdvancedDriverMarker.displayName = 'AdvancedDriverMarker';

/** Marcador clasico (sin Map ID): icono svg horneado por estado y la patente como etiqueta. */
const ClassicDriverMarker: React.FC<DriverMarkerProps> = React.memo(({ feature, onSelectTrip }) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [markerRef, marker] = useMarkerRef();
  const [lng, lat] = feature.geometry.coordinates;
  const status = feature.properties.availabilityStatus;
  const connectionStatus = feature.properties.connectionStatus;
  const caption = markerCaption(feature);
  const icon = useMemo(() => buildClassicCarIcon(status, connectionStatus), [status, connectionStatus]);
  const label = useMemo<google.maps.MarkerLabel | undefined>(
    () =>
      caption
        ? { text: caption, color: '#ffffff', fontSize: '11px', fontWeight: '700', className: 'tb-marker-label' }
        : undefined,
    [caption],
  );

  return (
    <>
      <Marker
        ref={markerRef}
        position={{ lat, lng }}
        icon={icon}
        label={label}
        optimized={false}
        zIndex={
          infoOpen
            ? 1000
            : connectionStatus === 'reconnecting'
              ? 25
              : status === 'in_trip'
                ? 20
                : 10
        }
        onClick={() => setInfoOpen((open) => !open)}
      />
      {infoOpen && marker && (
        <InfoWindow anchor={marker} headerDisabled className="tb-driver-info" onCloseClick={() => setInfoOpen(false)}>
          <DriverPopupContent feature={feature} onSelectTrip={onSelectTrip} />
        </InfoWindow>
      )}
    </>
  );
});
ClassicDriverMarker.displayName = 'ClassicDriverMarker';

/** Zoom maximo al encuadrar la flota: con uno o dos choferes juntos, fitBounds se iba al zoom de calle. */
const MAX_FLEET_ZOOM = 15;

/** Encuadra a todos los choferes sin pasar de `MAX_FLEET_ZOOM`. */
function fitFleet(map: google.maps.Map, features: DriverLocationFeature[]) {
  if (features.length === 1) {
    const [lng, lat] = features[0].geometry.coordinates;
    map.setCenter({ lat, lng });
    map.setZoom(MAX_FLEET_ZOOM);
    return;
  }
  const bounds = new google.maps.LatLngBounds();
  features.forEach((f) => bounds.extend({ lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }));
  map.fitBounds(bounds, 80);
  google.maps.event.addListenerOnce(map, 'idle', () => {
    if ((map.getZoom() ?? 0) > MAX_FLEET_ZOOM) map.setZoom(MAX_FLEET_ZOOM);
  });
}

interface FlyTarget {
  lat: number;
  lng: number;
  zoom?: number;
  seq: number;
}

interface MapControllerProps {
  features: DriverLocationFeature[];
  recenterTrigger: number;
  flyTarget: FlyTarget | null;
  isFullscreen?: boolean;
}

/** Equivalente a los hooks useMap de react-leaflet: fit bounds inicial, recentrado, vuelo a coordenadas y resize en fullscreen. */
function MapController({ features, recenterTrigger, flyTarget, isFullscreen }: MapControllerProps) {
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    if (!map || features.length === 0 || hasFittedRef.current) return;
    fitFleet(map, features);
    hasFittedRef.current = true;
  }, [map, features]);

  useEffect(() => {
    if (!map || recenterTrigger === 0) return;
    if (features.length === 0) {
      map.setCenter(DEFAULT_CENTER);
      map.setZoom(13);
      return;
    }
    fitFleet(map, features);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, recenterTrigger]);

  useEffect(() => {
    if (!map || !flyTarget) return;
    map.panTo({ lat: flyTarget.lat, lng: flyTarget.lng });
    map.setZoom(flyTarget.zoom ?? 14);
  }, [map, flyTarget]);

  useEffect(() => {
    if (!map) return;
    const timer1 = setTimeout(() => google.maps.event.trigger(map, 'resize'), 100);
    const timer2 = setTimeout(() => google.maps.event.trigger(map, 'resize'), 300);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [map, isFullscreen]);

  return null;
}

export interface LiveMapEditorProps {
  active: boolean;
  shapeType: RedZoneShapeType;
  severity: RedZoneSeverity;
  polygonCoords: LatLngPoint[];
  circleCenter: LatLngPoint | null;
  circleRadiusMeters: number;
  onPolygonChange: (coords: LatLngPoint[]) => void;
  onCircleChange: (center: LatLngPoint, radiusMeters: number) => void;
}

interface Props {
  features: DriverLocationFeature[];
  filterStatus: 'all' | 'online' | 'in_trip' | 'offline';
  onFilterStatusChange: (status: 'all' | 'online' | 'in_trip' | 'offline') => void;
  onSelectTrip?: (tripId: string) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  redZones?: RedZone[];
  dangerClusters?: CommunityDangerCluster[];
  editingZoneId?: string | null;
  selectedClusterId?: string | null;
  externalFlyTarget?: FlyTarget | null;
  onSelectZone?: (zone: RedZone) => void;
  onSelectCluster?: (cluster: CommunityDangerCluster) => void;
  editor?: LiveMapEditorProps;
}

interface MapLayersState {
  drivers: boolean;
  fleetHeatmap: boolean;
  demandHeatmap: boolean;
  officialRedZones: boolean;
  communityReports: boolean;
}

export const LiveMapCanvas: React.FC<Props> = ({
  features,
  filterStatus,
  onFilterStatusChange,
  onSelectTrip,
  isFullscreen = false,
  onToggleFullscreen,
  redZones = [],
  dangerClusters = [],
  editingZoneId = null,
  selectedClusterId = null,
  externalFlyTarget = null,
  onSelectZone,
  onSelectCluster,
  editor,
}) => {
  const [recenterCount, setRecenterCount] = useState(0);
  const [internalFlyTarget, setInternalFlyTarget] = useState<FlyTarget | null>(null);
  const [layers, setLayers] = useState<MapLayersState>({
    drivers: true,
    fleetHeatmap: false,
    demandHeatmap: false,
    officialRedZones: true,
    communityReports: true,
  });

  const activeFlyTarget = useMemo<FlyTarget | null>(() => {
    if (externalFlyTarget && internalFlyTarget) {
      return externalFlyTarget.seq >= internalFlyTarget.seq ? externalFlyTarget : internalFlyTarget;
    }
    return externalFlyTarget ?? internalFlyTarget;
  }, [externalFlyTarget, internalFlyTarget]);

  const toggleLayer = (key: keyof MapLayersState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const { data: demand } = useQuery({
    queryKey: ['demand-heatmap', 30],
    queryFn: () => getDemandHeatmap(30),
    enabled: layers.demandHeatmap,
    staleTime: 5 * 60_000,
  });

  // Oferta: los choferes conectados (en linea o en viaje), cada uno con peso 1.
  const supplyPoints = useMemo<HeatPoint[]>(
    () =>
      features.map((feat) => ({ lat: feat.geometry.coordinates[1], lng: feat.geometry.coordinates[0], weight: 1 })),
    [features],
  );

  // Nota: `defaultCenter` del Map solo se lee al montar (prop no controlada), asi que
  // recalcular esto cuando cambian los datos no hace que el mapa se recentre solo.
  const initialCenter = useMemo<google.maps.LatLngLiteral>(() => {
    if (features.length > 0) {
      return { lat: features[0].geometry.coordinates[1], lng: features[0].geometry.coordinates[0] };
    }
    return DEFAULT_CENTER;
  }, [features]);

  const handleAirportClick = () => {
    setInternalFlyTarget({ ...AIRPORT_COORDS, zoom: 14, seq: Date.now() });
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-neutral-900 transition-all ${
        isFullscreen
          ? 'rounded-none border-0 shadow-none'
          : 'min-h-[520px] rounded-xl border border-gray-200 dark:border-white/10 shadow-inner'
      }`}
    >
      <GoogleMapsProvider>
        <Map
          className="w-full h-full z-0"
          defaultCenter={initialCenter}
          defaultZoom={13}
          mapId={GOOGLE_MAPS_MAP_ID}
          styles={GOOGLE_MAPS_MAP_ID ? undefined : GOOGLE_MAPS_DARK_STYLE}
          disableDefaultUI
          zoomControl
          gestureHandling="greedy"
        >
          <MapController
            features={features}
            recenterTrigger={recenterCount}
            flyTarget={activeFlyTarget}
            isFullscreen={isFullscreen}
          />

          {layers.fleetHeatmap && <HeatLayer points={supplyPoints} color="#10B981" />}
          {layers.demandHeatmap && <HeatLayer points={demand?.points ?? []} color="#F59E0B" />}

          <RedZonesMapLayer
            zones={redZones}
            clusters={dangerClusters}
            showOfficialZones={layers.officialRedZones}
            showCommunityReports={layers.communityReports}
            editingZoneId={editingZoneId}
            selectedClusterId={selectedClusterId}
            onSelectZone={(zone) => onSelectZone?.(zone)}
            onSelectCluster={(cluster) => onSelectCluster?.(cluster)}
          />

          {editor && (
            <RedZoneGeometryEditor
              active={editor.active}
              shapeType={editor.shapeType}
              severity={editor.severity}
              polygonCoords={editor.polygonCoords}
              circleCenter={editor.circleCenter}
              circleRadiusMeters={editor.circleRadiusMeters}
              onPolygonChange={editor.onPolygonChange}
              onCircleChange={editor.onCircleChange}
            />
          )}

          {layers.drivers &&
            features.map((feat) =>
              supportsAdvancedMarkers ? (
                <AdvancedDriverMarker key={feat.properties.driverId} feature={feat} onSelectTrip={onSelectTrip} />
              ) : (
                <ClassicDriverMarker key={feat.properties.driverId} feature={feat} onSelectTrip={onSelectTrip} />
              ),
            )}
        </Map>
      </GoogleMapsProvider>

      {/* Banner flotante cuando está activo el editor geoespacial */}
      {editor?.active && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[410] flex items-center gap-2 rounded-full border border-champagne-gold/60 bg-neutral-950/95 px-4 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur-md pointer-events-none">
          <span className="h-2 w-2 rounded-full bg-champagne-gold animate-pulse" />
          <span>
            {editor.shapeType === 'polygon'
              ? 'Modo dibujo: hacé clic en el mapa para marcar vértices y arrastralos para editar'
              : 'Modo radio: hacé clic en el mapa para ubicar el centro y arrastrá el borde para ajustar'}
          </span>
        </div>
      )}

      {/* Overlay Superior Izquierdo: Leyenda de estados y capas */}
      <div className="absolute top-4 left-4 z-[400] bg-neutral-900/90 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-xl pointer-events-auto max-w-[210px]">
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-2">
          Choferes conectados
        </span>
        <div className="space-y-1.5 text-xs text-gray-200">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span>Disponible</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
            <span>En viaje</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
            <span>
              Sin conexión
              {features.some((f) => f.properties.connectionStatus === 'reconnecting') && (
                <strong className="ml-1 text-red-400">
                  ({features.filter((f) => f.properties.connectionStatus === 'reconnecting').length})
                </strong>
              )}
            </span>
          </div>
        </div>
        {features.length === 0 && (
          <p className="mt-1.5 text-[11px] text-gray-400">No hay choferes conectados ahora.</p>
        )}

        {(layers.officialRedZones || layers.communityReports) && (
          <div className="mt-2.5 pt-2.5 border-t border-white/10 space-y-1.5 text-xs text-gray-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
              Seguridad y alertas
            </span>
            {layers.officialRedZones && (
              <>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400/80 border border-amber-300" />
                  <span>Precaución</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-orange-500/80 border border-orange-300" />
                  <span>Alto riesgo</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-red-500/80 border border-red-300" />
                  <span>Restringida</span>
                </div>
              </>
            )}
            {layers.communityReports && (
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 border border-fuchsia-300" />
                <span>Reportes choferes ({dangerClusters.length})</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Overlay Superior Derecho: Botón Ampliar Mapa */}
      {onToggleFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="absolute top-4 right-4 z-[400] flex items-center gap-1.5 bg-neutral-900/90 hover:bg-neutral-800 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-xl border border-white/10 backdrop-blur-md transition-all pointer-events-auto"
          title={isFullscreen ? 'Salir de pantalla completa (Esc)' : 'Modo TV / Pantalla completa'}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5 text-champagne-gold" />
              <span>Salir (Esc)</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-champagne-gold" />
              <span>Modo TV / Pantalla completa</span>
            </>
          )}
        </button>
      )}

      {/* Overlay Inferior Izquierdo: Capas simultáneas y accesos rápidos */}
      <div className="absolute bottom-4 left-4 right-14 z-[400] flex flex-wrap items-center gap-1.5 pointer-events-auto">
        {filterStatus !== 'all' && (
          <button
            type="button"
            onClick={() => onFilterStatusChange('all')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold backdrop-blur-md bg-neutral-900/90 text-gray-300 hover:text-white border border-white/10 hover:bg-neutral-800 transition-all shadow-md"
          >
            Todos los estados
          </button>
        )}

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-neutral-950/90 border border-white/10 p-1 backdrop-blur-md shadow-xl">
          <span className="hidden sm:inline-flex items-center gap-1 px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            <Layers className="w-3 h-3 text-champagne-gold" />
            Capas
          </span>

          <button
            type="button"
            onClick={() => toggleLayer('drivers')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              layers.drivers ? 'bg-champagne-gold text-neutral-950' : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Choferes
          </button>

          <button
            type="button"
            onClick={() => toggleLayer('fleetHeatmap')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              layers.fleetHeatmap
                ? 'bg-emerald-500 text-neutral-950'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Densidad flota
          </button>

          <button
            type="button"
            onClick={() => toggleLayer('demandHeatmap')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              layers.demandHeatmap
                ? 'bg-amber-500 text-neutral-950'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Pedidos 30d{layers.demandHeatmap && demand ? ` (${demand.total})` : ''}
          </button>

          <button
            type="button"
            onClick={() => toggleLayer('officialRedZones')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              layers.officialRedZones
                ? 'bg-red-500 text-white'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Zonas Rojas ({redZones.filter((z) => z.isActive).length})
          </button>

          <button
            type="button"
            onClick={() => toggleLayer('communityReports')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              layers.communityReports
                ? 'bg-purple-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Reportes ({dangerClusters.length})
          </button>
        </div>

        {/* Zona aeropuerto */}
        <button
          type="button"
          onClick={handleAirportClick}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold backdrop-blur-md bg-neutral-900/90 text-gray-300 hover:text-white border border-white/10 hover:bg-neutral-800 transition-all shadow-md"
        >
          <Compass className="w-3.5 h-3.5 text-champagne-gold" />
          <span>Aeropuerto</span>
        </button>
      </div>

      {/* Botón Flotante Superior Derecho: Centrar Flota */}
      <button
        type="button"
        onClick={() => setRecenterCount((c) => c + 1)}
        className="absolute top-16 right-4 z-[400] flex items-center gap-1.5 bg-neutral-900/90 hover:bg-neutral-800 text-white text-xs font-semibold px-3 py-2 rounded-lg shadow-xl border border-white/10 backdrop-blur-md transition-all pointer-events-auto"
      >
        <Locate className="w-3.5 h-3.5 text-champagne-gold" />
        <span>Centrar</span>
      </button>
    </div>
  );
};
