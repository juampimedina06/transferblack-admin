import React, { useEffect, useRef } from 'react';
import { useMap } from '@vis.gl/react-google-maps';
import {
  RED_ZONE_SEVERITY_META,
  type LatLngPoint,
  type RedZoneSeverity,
  type RedZoneShapeType,
} from '../../../core/redZones/interfaces/red-zone.interface';

interface RedZoneGeometryEditorProps {
  active: boolean;
  shapeType: RedZoneShapeType;
  severity: RedZoneSeverity;
  polygonCoords: LatLngPoint[];
  circleCenter: LatLngPoint | null;
  circleRadiusMeters: number;
  onPolygonChange: (coords: LatLngPoint[]) => void;
  onCircleChange: (center: LatLngPoint, radiusMeters: number) => void;
}

const MIN_RADIUS_METERS = 50;
const MAX_RADIUS_METERS = 20_000;

function clampRadius(radius: number): number {
  return Math.min(MAX_RADIUS_METERS, Math.max(MIN_RADIUS_METERS, Math.round(radius)));
}

function coordsEqual(a: LatLngPoint[], b: LatLngPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (Math.abs(a[i].lat - b[i].lat) > 1e-6 || Math.abs(a[i].lng - b[i].lng) > 1e-6) {
      return false;
    }
  }
  return true;
}

export const RedZoneGeometryEditor: React.FC<RedZoneGeometryEditorProps> = ({
  active,
  shapeType,
  severity,
  polygonCoords,
  circleCenter,
  circleRadiusMeters,
  onPolygonChange,
  onCircleChange,
}) => {
  const map = useMap();

  const polygonRef = useRef<google.maps.Polygon | null>(null);
  const circleRef = useRef<google.maps.Circle | null>(null);
  const vertexMarkersRef = useRef<google.maps.Circle[]>([]);
  const syncingRef = useRef(false);

  const polygonCoordsRef = useRef(polygonCoords);
  const circleRadiusRef = useRef(circleRadiusMeters);
  const onPolygonChangeRef = useRef(onPolygonChange);
  const onCircleChangeRef = useRef(onCircleChange);

  useEffect(() => {
    polygonCoordsRef.current = polygonCoords;
    circleRadiusRef.current = circleRadiusMeters;
    onPolygonChangeRef.current = onPolygonChange;
    onCircleChangeRef.current = onCircleChange;
  }, [polygonCoords, circleRadiusMeters, onPolygonChange, onCircleChange]);

  const severityMeta = RED_ZONE_SEVERITY_META[severity];

  // Cursor crosshair + map click handler to place vertices / circle center
  useEffect(() => {
    if (!map || !active) return;

    map.setOptions({ draggableCursor: 'crosshair' });
    const clickListener = map.addListener('click', (event: google.maps.MapMouseEvent) => {
      if (!event.latLng) return;
      const point: LatLngPoint = {
        lat: Number(event.latLng.lat().toFixed(6)),
        lng: Number(event.latLng.lng().toFixed(6)),
      };
      if (shapeType === 'polygon') {
        onPolygonChangeRef.current([...polygonCoordsRef.current, point]);
      } else {
        onCircleChangeRef.current(point, clampRadius(circleRadiusRef.current));
      }
    });

    return () => {
      clickListener.remove();
      map.setOptions({ draggableCursor: undefined });
    };
  }, [map, active, shapeType]);

  // Manage editable Polygon instance smoothly without breaking drag gestures
  useEffect(() => {
    if (!map || !active || shapeType !== 'polygon') {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
      vertexMarkersRef.current.forEach((m) => m.setMap(null));
      vertexMarkersRef.current = [];
      return;
    }

    // Show helper dots while user places vertices 1 and 2 before polygon closes
    vertexMarkersRef.current.forEach((m) => m.setMap(null));
    vertexMarkersRef.current = [];
    if (polygonCoords.length > 0 && polygonCoords.length < 3) {
      vertexMarkersRef.current = polygonCoords.map(
        (pt) =>
          new google.maps.Circle({
            map,
            center: pt,
            radius: 35,
            fillColor: severityMeta.color,
            fillOpacity: 0.9,
            strokeColor: '#FFFFFF',
            strokeWeight: 2,
            clickable: false,
            zIndex: 60,
          }),
      );
    }

    if (polygonCoords.length < 2) {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
      return;
    }

    let polygon = polygonRef.current;
    const listeners: google.maps.MapsEventListener[] = [];

    const readPath = (poly: google.maps.Polygon): LatLngPoint[] => {
      const path = poly.getPath();
      const next: LatLngPoint[] = [];
      for (let i = 0; i < path.getLength(); i += 1) {
        const pt = path.getAt(i);
        next.push({
          lat: Number(pt.lat().toFixed(6)),
          lng: Number(pt.lng().toFixed(6)),
        });
      }
      return next;
    };

    if (!polygon) {
      polygon = new google.maps.Polygon({
        map,
        paths: polygonCoords,
        fillColor: severityMeta.color,
        fillOpacity: Math.min(0.45, severityMeta.fillOpacity + 0.1),
        strokeColor: severityMeta.color,
        strokeOpacity: 1,
        strokeWeight: 3,
        editable: true,
        draggable: false,
        zIndex: 50,
      });
      polygonRef.current = polygon;
    } else {
      polygon.setOptions({
        fillColor: severityMeta.color,
        fillOpacity: Math.min(0.45, severityMeta.fillOpacity + 0.1),
        strokeColor: severityMeta.color,
      });
      const currentPath = readPath(polygon);
      if (!coordsEqual(currentPath, polygonCoords)) {
        syncingRef.current = true;
        polygon.setPath(polygonCoords);
        syncingRef.current = false;
      }
    }

    const syncFromMap = () => {
      if (syncingRef.current || !polygonRef.current) return;
      const updated = readPath(polygonRef.current);
      if (!coordsEqual(updated, polygonCoordsRef.current)) {
        onPolygonChangeRef.current(updated);
      }
    };

    const path = polygon.getPath();
    listeners.push(path.addListener('set_at', syncFromMap));
    listeners.push(path.addListener('insert_at', syncFromMap));
    listeners.push(path.addListener('remove_at', syncFromMap));

    return () => {
      listeners.forEach((l) => l.remove());
    };
  }, [map, active, shapeType, polygonCoords, severityMeta.color, severityMeta.fillOpacity]);

  // Manage editable & draggable Circle instance smoothly
  useEffect(() => {
    if (!map || !active || shapeType !== 'circle' || !circleCenter) {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
      return;
    }

    let circle = circleRef.current;
    if (!circle) {
      circle = new google.maps.Circle({
        map,
        center: circleCenter,
        radius: clampRadius(circleRadiusMeters),
        fillColor: severityMeta.color,
        fillOpacity: Math.min(0.45, severityMeta.fillOpacity + 0.1),
        strokeColor: severityMeta.color,
        strokeOpacity: 1,
        strokeWeight: 3,
        editable: true,
        draggable: true,
        zIndex: 50,
      });
      circleRef.current = circle;
    } else {
      circle.setOptions({
        fillColor: severityMeta.color,
        fillOpacity: Math.min(0.45, severityMeta.fillOpacity + 0.1),
        strokeColor: severityMeta.color,
      });

      const currentCenter = circle.getCenter();
      const centerDiffers =
        !currentCenter ||
        Math.abs(currentCenter.lat() - circleCenter.lat) > 1e-6 ||
        Math.abs(currentCenter.lng() - circleCenter.lng) > 1e-6;
      const targetRadius = clampRadius(circleRadiusMeters);
      const radiusDiffers = Math.abs(circle.getRadius() - targetRadius) > 1;

      if (centerDiffers || radiusDiffers) {
        syncingRef.current = true;
        if (centerDiffers) circle.setCenter(circleCenter);
        if (radiusDiffers) circle.setRadius(targetRadius);
        syncingRef.current = false;
      }
    }

    const syncCircle = () => {
      if (syncingRef.current || !circleRef.current) return;
      const c = circleRef.current.getCenter();
      if (!c) return;
      const nextCenter: LatLngPoint = {
        lat: Number(c.lat().toFixed(6)),
        lng: Number(c.lng().toFixed(6)),
      };
      const nextRadius = clampRadius(circleRef.current.getRadius());
      onCircleChangeRef.current(nextCenter, nextRadius);
    };

    const centerListener = circle.addListener('center_changed', syncCircle);
    const radiusListener = circle.addListener('radius_changed', syncCircle);

    return () => {
      centerListener.remove();
      radiusListener.remove();
    };
  }, [map, active, shapeType, circleCenter, circleRadiusMeters, severityMeta.color, severityMeta.fillOpacity]);

  // Final cleanup on unmount
  useEffect(() => {
    return () => {
      if (polygonRef.current) {
        polygonRef.current.setMap(null);
        polygonRef.current = null;
      }
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
      vertexMarkersRef.current.forEach((m) => m.setMap(null));
      vertexMarkersRef.current = [];
    };
  }, []);

  return null;
};
