import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ActiveTripsPanel } from './ActiveTripsPanel';
import type { TripListItem } from '../../../core/trips/interfaces/trip.interface';
import {
  DANGER_REPORT_CATEGORY_LABELS,
  RED_ZONE_POLICY_LABELS,
  RED_ZONE_SEVERITY_META,
  type CommunityDangerCluster,
  type DriverDangerReport,
  type RedZone,
} from '../../../core/redZones/interfaces/red-zone.interface';

export type MapSidebarTab = 'trips' | 'zones' | 'reports';

interface RedZonesSidebarPanelProps {
  activeTab: MapSidebarTab;
  onTabChange: (tab: MapSidebarTab) => void;
  // Trips
  trips: TripListItem[];
  onSelectTrip: (tripId: string) => void;
  onOpenManualAssign: (trip: TripListItem) => void;
  onExpandRadius: (tripId: string) => void;
  isExpandingRadiusTripId: string | null;
  // Red zones
  zones: RedZone[];
  isLoadingZones: boolean;
  onCreateZone: () => void;
  onEditZone: (zone: RedZone) => void;
  onFocusZone: (zone: RedZone) => void;
  onToggleZone: (zone: RedZone) => void;
  togglingZoneId: string | null;
  onRequestDeleteZone: (zone: RedZone) => void;
  // Community reports
  clusters: CommunityDangerCluster[];
  reports: DriverDangerReport[];
  isLoadingReports: boolean;
  selectedCluster: CommunityDangerCluster | null;
  onSelectCluster: (cluster: CommunityDangerCluster | null) => void;
  onPromoteCluster: (cluster: CommunityDangerCluster, primaryReportId: string) => void;
  onDismissCluster: (primaryReportId: string) => void;
  isDismissingReport: boolean;
}

function formatExpiration(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTtlRemaining(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Vencido';
  const mins = Math.ceil(diffMs / 60_000);
  if (mins < 60) return `vence en ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `vence en ${hours} h`;
  return `vence en ${Math.floor(hours / 24)} d`;
}

function formatTimeWindow(startHour: number, endHour: number): string {
  return `${String(startHour).padStart(2, '0')}:00–${String(endHour).padStart(2, '0')}:00`;
}

export const RedZonesSidebarPanel: React.FC<RedZonesSidebarPanelProps> = ({
  activeTab,
  onTabChange,
  trips,
  onSelectTrip,
  onOpenManualAssign,
  onExpandRadius,
  isExpandingRadiusTripId,
  zones,
  isLoadingZones,
  onCreateZone,
  onEditZone,
  onFocusZone,
  onToggleZone,
  togglingZoneId,
  onRequestDeleteZone,
  clusters,
  reports,
  isLoadingReports,
  selectedCluster,
  onSelectCluster,
  onPromoteCluster,
  onDismissCluster,
  isDismissingReport,
}) => {
  const [zoneSearch, setZoneSearch] = useState('');
  const [zoneStatusFilter, setZoneStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const filteredZones = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    return zones.filter((z) => {
      if (zoneStatusFilter === 'active' && !z.isActive) return false;
      if (zoneStatusFilter === 'inactive' && z.isActive) return false;
      if (!q) return true;
      return (
        z.name.toLowerCase().includes(q) ||
        (z.description ?? '').toLowerCase().includes(q) ||
        RED_ZONE_POLICY_LABELS[z.policy].toLowerCase().includes(q)
      );
    });
  }, [zones, zoneSearch, zoneStatusFilter]);

  const clusterReports = useMemo(() => {
    if (!selectedCluster) return [];
    return reports.filter((r) => r.clusterId === selectedCluster.clusterId);
  }, [reports, selectedCluster]);

  const primaryReportForCluster = clusterReports[0] ?? null;

  return (
    <aside className="tb-admin-card w-full lg:w-[390px] xl:w-[430px] flex-shrink-0 rounded-xl flex flex-col h-full overflow-hidden">
      {/* Segmented pill tabs */}
      <div className="p-3 border-b border-gray-200 dark:border-white/10">
        <div className="tb-admin-pill grid grid-cols-3 gap-1 rounded-full p-1">
          <button
            type="button"
            onClick={() => onTabChange('trips')}
            className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'trips'
                ? 'bg-white dark:bg-white/[0.12] text-gray-900 dark:text-champagne-gold shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <span>Viajes</span>
            <span className="text-[10px] font-bold opacity-75">({trips.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('zones')}
            className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'zones'
                ? 'bg-white dark:bg-white/[0.12] text-gray-900 dark:text-champagne-gold shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <span>Zonas</span>
            <span className="text-[10px] font-bold opacity-75">({zones.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('reports')}
            className={`rounded-full px-2.5 py-1.5 text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'reports'
                ? 'bg-white dark:bg-white/[0.12] text-gray-900 dark:text-champagne-gold shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <span>Reportes</span>
            {clusters.length > 0 && (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-purple-600 px-1 text-[10px] font-bold text-white">
                {clusters.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab 1: Active Trips */}
      {activeTab === 'trips' && (
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <ActiveTripsPanel
            embedded
            trips={trips}
            onSelectTrip={onSelectTrip}
            onOpenManualAssign={onOpenManualAssign}
            onExpandRadius={onExpandRadius}
            isExpandingRadiusTripId={isExpandingRadiusTripId}
          />
        </div>
      )}

      {/* Tab 2: Official Red Zones */}
      {activeTab === 'zones' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="p-3.5 border-b border-gray-200 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={zoneSearch}
                  onChange={(e) => setZoneSearch(e.target.value)}
                  placeholder="Buscar zona..."
                  className="w-full rounded-full border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.04] pl-8 pr-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none transition-colors"
                />
              </div>
              <button
                type="button"
                onClick={onCreateZone}
                className="tb-btn-electrum inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Nueva zona
              </button>
            </div>

            <div className="tb-admin-pill grid grid-cols-3 gap-1 rounded-full p-1 text-[11px]">
              {(
                [
                  { id: 'all', label: `Todas (${zones.length})` },
                  { id: 'active', label: `Activas (${zones.filter((z) => z.isActive).length})` },
                  { id: 'inactive', label: `Inactivas (${zones.filter((z) => !z.isActive).length})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setZoneStatusFilter(opt.id)}
                  className={`rounded-full px-2 py-1 font-semibold transition-all text-center ${
                    zoneStatusFilter === opt.id
                      ? 'bg-white dark:bg-white/[0.12] text-gray-900 dark:text-champagne-gold shadow-sm'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-white/5 scrollbar-thin">
            {isLoadingZones ? (
              <div className="p-8 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" />
                Cargando Zonas Rojas...
              </div>
            ) : filteredZones.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-100/80 dark:bg-white/[0.04] text-gray-400 dark:text-gray-500">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-[230px]">
                  <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    {zones.length === 0 ? 'Sin Zonas Rojas configuradas' : 'Sin resultados'}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                    {zones.length === 0
                      ? 'Dibujá polígonos o radios de riesgo directo sobre el mapa.'
                      : 'Probá limpiando el buscador o cambiando el filtro.'}
                  </p>
                </div>
                {zones.length === 0 && (
                  <button
                    type="button"
                    onClick={onCreateZone}
                    className="tb-btn-rhodium inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all"
                  >
                    <Plus className="w-3.5 h-3.5 text-champagne-gold" />
                    Dibujar primera zona
                  </button>
                )}
              </div>
            ) : (
              filteredZones.map((zone) => {
                const sevMeta = RED_ZONE_SEVERITY_META[zone.severity];
                const isToggling = togglingZoneId === zone.id;
                return (
                  <div
                    key={zone.id}
                    className="p-3.5 hover:bg-gray-50/80 dark:hover:bg-white/[0.03] transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onFocusZone(zone)}
                        className="text-left min-w-0 flex-1 group"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${sevMeta.dotClass}`} />
                          <span className="font-semibold text-xs text-gray-900 dark:text-white truncate group-hover:text-champagne-gold transition-colors">
                            {zone.name}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                          <span className={`font-medium ${sevMeta.textClass}`}>{sevMeta.label}</span>
                          <span>·</span>
                          <span>{RED_ZONE_POLICY_LABELS[zone.policy]}</span>
                        </div>
                      </button>

                      {/* Quick active/inactive switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={zone.isActive}
                        disabled={isToggling}
                        onClick={() => onToggleZone(zone)}
                        title={zone.isActive ? 'Desactivar zona' : 'Activar zona'}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
                          zone.isActive ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-white/20'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                            zone.isActive ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Metadata row */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            zone.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                          }`}
                        />
                        {zone.isActive ? 'Activa' : 'Inactiva'}
                      </span>
                      <span>
                        {zone.shapeType === 'polygon'
                          ? `Polígono (${zone.polygonCoords?.length ?? 0} vért.)`
                          : `Radio ${zone.radiusMeters ?? 0} m`}
                      </span>
                      {zone.policy === 'surcharge' && zone.surchargeValue != null && (
                        <span className="font-medium text-amber-700 dark:text-amber-400">
                          +{zone.surchargeType === 'percentage' ? `${zone.surchargeValue}%` : `$${zone.surchargeValue}`}
                        </span>
                      )}
                      {zone.activeTimeWindow && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTimeWindow(zone.activeTimeWindow.startHour, zone.activeTimeWindow.endHour)}
                        </span>
                      )}
                      {zone.source === 'community_promoted' && (
                        <span className="text-purple-600 dark:text-purple-400 font-medium">Comunidad</span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onFocusZone(zone)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
                      >
                        <MapPin className="w-3 h-3" />
                        Ver
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditZone(zone)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-gray-800 dark:text-champagne-gold hover:bg-gray-100 dark:hover:bg-white/10"
                      >
                        <Pencil className="w-3 h-3" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteZone(zone)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3 h-3" />
                        Eliminar
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Community Danger Reports Moderation */}
      {activeTab === 'reports' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {selectedCluster ? (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="p-3.5 border-b border-gray-200 dark:border-white/10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCluster(null)}
                  className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-white/10"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs font-bold text-gray-900 dark:text-white truncate">
                    {DANGER_REPORT_CATEGORY_LABELS[selectedCluster.dominantCategory]}
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {selectedCluster.reportCount} reporte(s) · Radio {selectedCluster.radiusMeters} m ·{' '}
                    {formatTtlRemaining(selectedCluster.expiresAt)}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 scrollbar-thin">
                <div className="rounded-xl border border-purple-200 dark:border-purple-500/30 bg-purple-50/70 dark:bg-purple-500/10 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between text-purple-900 dark:text-purple-200 font-semibold">
                    <span>Expiración del TTL</span>
                    <span>{formatExpiration(selectedCluster.expiresAt)}</span>
                  </div>
                  <p className="text-[11px] text-purple-800/80 dark:text-purple-300/80">
                    Centro: {selectedCluster.centerLat.toFixed(5)}, {selectedCluster.centerLng.toFixed(5)}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
                    Reportes del cluster ({clusterReports.length})
                  </span>
                  {clusterReports.length === 0 ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      No se encontraron detalles individuales para este cluster.
                    </p>
                  ) : (
                    clusterReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.03] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-gray-900 dark:text-white">
                            {DANGER_REPORT_CATEGORY_LABELS[rep.category]}
                          </span>
                          <span className="text-[10px] text-gray-500 dark:text-gray-400">
                            {formatExpiration(rep.createdAt)}
                          </span>
                        </div>
                        {rep.comment && (
                          <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                            “{rep.comment}”
                          </p>
                        )}
                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <span className="font-mono text-gray-500 dark:text-gray-400">
                            Viaje {rep.tripId.slice(0, 8)}…
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectTrip(rep.tripId)}
                            className="inline-flex items-center gap-1 font-semibold text-champagne-gold hover:underline"
                          >
                            Ver viaje
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Moderation actions */}
              <div className="p-3.5 border-t border-gray-200 dark:border-white/10 space-y-2 bg-gray-50/50 dark:bg-white/[0.02]">
                <button
                  type="button"
                  disabled={!primaryReportForCluster || isDismissingReport}
                  onClick={() => {
                    if (primaryReportForCluster) {
                      onPromoteCluster(selectedCluster, primaryReportForCluster.id);
                    }
                  }}
                  className="tb-btn-electrum w-full inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all disabled:opacity-50"
                >
                  <ShieldAlert className="w-4 h-4" />
                  Promover a Zona Roja Oficial
                </button>
                <button
                  type="button"
                  disabled={!primaryReportForCluster || isDismissingReport}
                  onClick={() => {
                    if (primaryReportForCluster) {
                      onDismissCluster(primaryReportForCluster.id);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors disabled:opacity-50"
                >
                  {isDismissingReport ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Descartando...
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      Descartar reporte(s)
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-white/5 scrollbar-thin">
              {isLoadingReports ? (
                <div className="p-8 flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <Loader2 className="w-4 h-4 animate-spin text-champagne-gold" />
                  Cargando reportes comunitarios...
                </div>
              ) : clusters.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <AlertTriangle className="w-8 h-8 mx-auto text-gray-400 dark:text-gray-600" />
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    No hay reportes comunitarios activos para moderar.
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Cuando un conductor reporte una zona peligrosa desde la app, aparecerá aquí y en el mapa.
                  </p>
                </div>
              ) : (
                clusters.map((cluster) => (
                  <button
                    key={cluster.clusterId}
                    type="button"
                    onClick={() => onSelectCluster(cluster)}
                    className="w-full text-left p-3.5 hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-white">
                        <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
                        {DANGER_REPORT_CATEGORY_LABELS[cluster.dominantCategory]}
                      </span>
                      <span className="rounded-full bg-purple-100 dark:bg-purple-500/20 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:text-purple-200">
                        {cluster.reportCount} {cluster.reportCount === 1 ? 'reporte' : 'reportes'}
                      </span>
                    </div>
                    {cluster.latestComment && (
                      <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">
                        “{cluster.latestComment}”
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>Radio {cluster.radiusMeters} m</span>
                      <span>{formatTtlRemaining(cluster.expiresAt)}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
