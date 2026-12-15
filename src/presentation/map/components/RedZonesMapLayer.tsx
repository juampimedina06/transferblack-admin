import React, { useEffect, useMemo } from 'react';
import { AdvancedMarker, Marker, useMap } from '@vis.gl/react-google-maps';
import { AlertTriangle } from 'lucide-react';
import {
  DANGER_REPORT_CATEGORY_LABELS,
  RED_ZONE_SEVERITY_META,
  type CommunityDangerCluster,
  type RedZone,
} from '../../../core/redZones/interfaces/red-zone.interface';
import { supportsAdvancedMarkers } from '../../shared/googleMaps/googleMapsConfig';

interface RedZonesMapLayerProps {
  zones: RedZone[];
  clusters: CommunityDangerCluster[];
  showOfficialZones: boolean;
  showCommunityReports: boolean;
  editingZoneId?: string | null;
  selectedClusterId?: string | null;
  onSelectZone: (zone: RedZone) => void;
  onSelectCluster: (cluster: CommunityDangerCluster) => void;
}

const COMMUNITY_COLOR = '#A855F7';

function formatTtlShort(expiresAt: string): string {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 'Por vencer';
  const totalMin = Math.ceil(diffMs / 60_000);
  if (totalMin < 60) return `${totalMin}m`;
  const hours = Math.floor(totalMin / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

function buildClassicClusterIcon(reportCount: number, isSelected: boolean): google.maps.Icon {
  const stroke = isSelected ? '#F5D0FE' : '#C084FC';
  const fill = isSelected ? '#9333EA' : '#581C87';
  const label = reportCount > 99 ? '99+' : String(reportCount);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44">
    <circle cx="22" cy="22" r="19" fill="${COMMUNITY_COLOR}" fill-opacity="0.28" />
    <circle cx="22" cy="22" r="14" fill="${fill}" stroke="${stroke}" stroke-width="2.5" />
    <text x="22" y="26" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="12" font-weight="800">${label}</text>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: { width: 44, height: 44 } as google.maps.Size,
    anchor: { x: 22, y: 22 } as google.maps.Point,
  };
}

export const RedZonesMapLayer: React.FC<RedZonesMapLayerProps> = ({
  zones,
  clusters,
  showOfficialZones,
  showCommunityReports,
  editingZoneId = null,
  selectedClusterId = null,
  onSelectZone,
  onSelectCluster,
}) => {
  const map = useMap();

  const visibleZones = useMemo(
    () => (showOfficialZones ? zones.filter((z) => z.id !== editingZoneId) : []),
    [zones, showOfficialZones, editingZoneId],
  );

  // Render official Red Zones as native Google Maps Polygons / Circles
  useEffect(() => {
    if (!map || visibleZones.length === 0) return;

    const overlays: Array<google.maps.Polygon | google.maps.Circle> = [];
    const listeners: google.maps.MapsEventListener[] = [];

    for (const zone of visibleZones) {
      const meta = RED_ZONE_SEVERITY_META[zone.severity];
      const fillOpacity = zone.isActive ? meta.fillOpacity : 0.08;
      const strokeOpacity = zone.isActive ? 0.92 : 0.4;
      const strokeWeight = zone.isActive ? 2.5 : 1.5;

      if (zone.shapeType === 'polygon' && zone.polygonCoords && zone.polygonCoords.length >= 3) {
        const polygon = new google.maps.Polygon({
          map,
          paths: zone.polygonCoords.map((p) => ({ lat: p.lat, lng: p.lng })),
          fillColor: meta.color,
          fillOpacity,
          strokeColor: meta.color,
          strokeOpacity,
          strokeWeight,
          clickable: true,
          zIndex: zone.isActive ? 5 : 2,
        });
        listeners.push(polygon.addListener('click', () => onSelectZone(zone)));
        overlays.push(polygon);
      } else if (
        zone.shapeType === 'circle' &&
        zone.centerLat != null &&
        zone.centerLng != null &&
        zone.radiusMeters != null
      ) {
        const circle = new google.maps.Circle({
          map,
          center: { lat: zone.centerLat, lng: zone.centerLng },
          radius: zone.radiusMeters,
          fillColor: meta.color,
          fillOpacity,
          strokeColor: meta.color,
          strokeOpacity,
          strokeWeight,
          clickable: true,
          zIndex: zone.isActive ? 5 : 2,
        });
        listeners.push(circle.addListener('click', () => onSelectZone(zone)));
        overlays.push(circle);
      }
    }

    return () => {
      listeners.forEach((l) => l.remove());
      overlays.forEach((o) => o.setMap(null));
    };
  }, [map, visibleZones, onSelectZone]);

  // Render Community Danger Clusters as translucent purple circles
  useEffect(() => {
    if (!map || !showCommunityReports || clusters.length === 0) return;

    const circles: google.maps.Circle[] = [];
    const listeners: google.maps.MapsEventListener[] = [];

    for (const cluster of clusters) {
      const isSelected = cluster.clusterId === selectedClusterId;
      const circle = new google.maps.Circle({
        map,
        center: { lat: cluster.centerLat, lng: cluster.centerLng },
        radius: cluster.radiusMeters,
        fillColor: COMMUNITY_COLOR,
        fillOpacity: isSelected ? 0.3 : 0.16,
        strokeColor: isSelected ? '#F5D0FE' : '#C084FC',
        strokeOpacity: isSelected ? 0.95 : 0.75,
        strokeWeight: isSelected ? 3 : 2,
        clickable: true,
        zIndex: isSelected ? 8 : 6,
      });
      listeners.push(circle.addListener('click', () => onSelectCluster(cluster)));
      circles.push(circle);
    }

    return () => {
      listeners.forEach((l) => l.remove());
      circles.forEach((c) => c.setMap(null));
    };
  }, [map, clusters, showCommunityReports, selectedClusterId, onSelectCluster]);

  if (!showCommunityReports || clusters.length === 0) {
    return null;
  }

  return (
    <>
      {clusters.map((cluster) => {
        const isSelected = cluster.clusterId === selectedClusterId;
        const categoryLabel = DANGER_REPORT_CATEGORY_LABELS[cluster.dominantCategory];
        const ttlShort = formatTtlShort(cluster.expiresAt);

        if (supportsAdvancedMarkers) {
          return (
            <AdvancedMarker
              key={cluster.clusterId}
              position={{ lat: cluster.centerLat, lng: cluster.centerLng }}
              zIndex={isSelected ? 40 : 18}
              onClick={() => onSelectCluster(cluster)}
            >
              <button
                type="button"
                className={`group flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold text-white shadow-lg transition-transform hover:scale-105 ${
                  isSelected
                    ? 'border-fuchsia-200 bg-purple-700 ring-2 ring-purple-400/70'
                    : 'border-purple-400/70 bg-purple-950/95 hover:bg-purple-900'
                }`}
                title={`${categoryLabel} · ${cluster.reportCount} reporte(s) · Vence en ${ttlShort}`}
              >
                <AlertTriangle className="h-3.5 w-3.5 text-fuchsia-300 shrink-0" />
                <span>{cluster.reportCount}</span>
                <span className="hidden sm:inline max-w-[110px] truncate font-medium text-purple-100">
                  {categoryLabel}
                </span>
                <span className="text-[10px] font-normal text-purple-300">· {ttlShort}</span>
              </button>
            </AdvancedMarker>
          );
        }

        return (
          <Marker
            key={cluster.clusterId}
            position={{ lat: cluster.centerLat, lng: cluster.centerLng }}
            icon={buildClassicClusterIcon(cluster.reportCount, isSelected)}
            title={`${categoryLabel} · ${cluster.reportCount} reporte(s) · Vence en ${ttlShort}`}
            zIndex={isSelected ? 40 : 18}
            onClick={() => onSelectCluster(cluster)}
          />
        );
      })}
    </>
  );
};
