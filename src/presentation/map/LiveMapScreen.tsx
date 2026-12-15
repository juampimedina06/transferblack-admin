import React, { useCallback, useMemo, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { LiveMapKpiBar } from './components/LiveMapKpiBar';
import { LiveMapCanvas, type LiveMapEditorProps } from './components/LiveMapCanvas';
import { ManualAssignModal } from './components/ManualAssignModal';
import {
  RedZoneEditorDrawer,
  type RedZoneEditorMode,
  type RedZoneEditorSubmitResult,
} from './components/RedZoneEditorDrawer';
import { RedZonesSidebarPanel, type MapSidebarTab } from './components/RedZonesSidebarPanel';
import { useLiveMap } from './hooks/useLiveMap';
import { useManualAssign } from './hooks/useManualAssign';
import { useExpandRadius } from './hooks/useExpandRadius';
import { useDangerReports, useRedZoneMutations, useRedZones } from './hooks/useRedZones';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import type { TripListItem } from '../../core/trips/interfaces/trip.interface';
import type {
  CommunityDangerCluster,
  LatLngPoint,
  RedZone,
  RedZoneSeverity,
  RedZoneShapeType,
} from '../../core/redZones/interfaces/red-zone.interface';
import { TripDetailDrawer } from '../trips/components/TripDetailDrawer';

interface EditorSession {
  mode: RedZoneEditorMode;
  editingZone: RedZone | null;
  promotingCluster: CommunityDangerCluster | null;
  promotingReportId: string | null;
}

function getZoneCenter(zone: RedZone): LatLngPoint | null {
  if (zone.shapeType === 'circle' && zone.centerLat != null && zone.centerLng != null) {
    return { lat: zone.centerLat, lng: zone.centerLng };
  }
  if (zone.polygonCoords && zone.polygonCoords.length > 0) {
    const sum = zone.polygonCoords.reduce(
      (acc, pt) => ({ lat: acc.lat + pt.lat, lng: acc.lng + pt.lng }),
      { lat: 0, lng: 0 },
    );
    return {
      lat: sum.lat / zone.polygonCoords.length,
      lng: sum.lng / zone.polygonCoords.length,
    };
  }
  return {
    lat: (zone.bboxMinLat + zone.bboxMaxLat) / 2,
    lng: (zone.bboxMinLng + zone.bboxMaxLng) / 2,
  };
}

export const LiveMapScreen: React.FC = () => {
  const {
    features,
    allFeatures,
    activeTrips,
    metrics,
    lastUpdated,
    filterStatus,
    setFilterStatus,
    refetchAll,
  } = useLiveMap();

  const redZonesQuery = useRedZones();
  const dangerReportsQuery = useDangerReports({ status: 'active' });
  const {
    createMutation,
    updateMutation,
    toggleMutation,
    deleteMutation,
    promoteMutation,
    dismissMutation,
  } = useRedZoneMutations();

  const redZones = useMemo(() => redZonesQuery.data ?? [], [redZonesQuery.data]);
  const dangerClusters = useMemo(() => dangerReportsQuery.data?.clusters ?? [], [dangerReportsQuery.data]);
  const dangerReports = useMemo(() => dangerReportsQuery.data?.reports ?? [], [dangerReportsQuery.data]);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<MapSidebarTab>('trips');
  const [selectedTripForModal, setSelectedTripForModal] = useState<TripListItem | null>(null);
  const [selectedTripDetailId, setSelectedTripDetailId] = useState<string | null>(null);
  const [expandingTripId, setExpandingTripId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Red zones & community moderation state
  const [editorSession, setEditorSession] = useState<EditorSession | null>(null);
  const [shapeType, setShapeType] = useState<RedZoneShapeType>('polygon');
  const [editorSeverity, setEditorSeverity] = useState<RedZoneSeverity>('high_risk');
  const [polygonCoords, setPolygonCoords] = useState<LatLngPoint[]>([]);
  const [circleCenter, setCircleCenter] = useState<LatLngPoint | null>(null);
  const [circleRadiusMeters, setCircleRadiusMeters] = useState<number>(300);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [togglingZoneId, setTogglingZoneId] = useState<string | null>(null);
  const [zonePendingDelete, setZonePendingDelete] = useState<RedZone | null>(null);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(null);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; zoom?: number; seq: number } | null>(null);

  const selectedCluster = useMemo(
    () => dangerClusters.find((c) => c.clusterId === selectedClusterId) ?? null,
    [dangerClusters, selectedClusterId],
  );

  const showNotification = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  }, []);

  const manualAssignMutation = useManualAssign({
    onSuccess: (data) => {
      showNotification(data.message || 'Conductor asignado exitosamente al viaje.');
      setSelectedTripForModal(null);
    },
    onError: (errorMsg) => {
      showNotification(errorMsg, 'error');
    },
  });

  const expandRadiusMutation = useExpandRadius({
    onSuccess: (data) => {
      showNotification(data.message || 'Radio de búsqueda ampliado con éxito.');
      setExpandingTripId(null);
    },
    onError: (errorMsg) => {
      showNotification(errorMsg, 'error');
      setExpandingTripId(null);
    },
  });

  const handleRefreshAll = () => {
    refetchAll();
    void redZonesQuery.refetch();
    void dangerReportsQuery.refetch();
  };

  const handleOpenManualAssign = (trip: TripListItem) => {
    setSelectedTripForModal(trip);
  };

  const handleConfirmAssign = async (tripId: string, driverId: string) => {
    await manualAssignMutation.mutateAsync({ tripId, driverId });
  };

  const handleExpandRadius = (tripId: string) => {
    setExpandingTripId(tripId);
    expandRadiusMutation.mutate({ tripId });
  };

  // --- Red Zone editor handlers ---
  const closeEditor = useCallback(() => {
    setEditorSession(null);
    setEditorError(null);
    setPolygonCoords([]);
    setCircleCenter(null);
  }, []);

  const handleStartCreateZone = useCallback(() => {
    setEditorError(null);
    setShapeType('polygon');
    setEditorSeverity('high_risk');
    setPolygonCoords([]);
    setCircleCenter(null);
    setCircleRadiusMeters(300);
    setSidebarTab('zones');
    setEditorSession({
      mode: 'create',
      editingZone: null,
      promotingCluster: null,
      promotingReportId: null,
    });
  }, []);

  const handleFocusZone = useCallback((zone: RedZone) => {
    const center = getZoneCenter(zone);
    if (center) {
      setFlyTarget({ ...center, zoom: 14, seq: Date.now() });
    }
  }, []);

  const handleStartEditZone = useCallback(
    (zone: RedZone) => {
      setEditorError(null);
      setShapeType(zone.shapeType);
      setEditorSeverity(zone.severity);
      if (zone.shapeType === 'polygon') {
        setPolygonCoords(zone.polygonCoords ?? []);
        setCircleCenter(null);
        setCircleRadiusMeters(300);
      } else {
        setPolygonCoords([]);
        setCircleCenter(
          zone.centerLat != null && zone.centerLng != null
            ? { lat: zone.centerLat, lng: zone.centerLng }
            : null,
        );
        setCircleRadiusMeters(zone.radiusMeters ?? 300);
      }
      setSidebarTab('zones');
      setEditorSession({
        mode: 'edit',
        editingZone: zone,
        promotingCluster: null,
        promotingReportId: null,
      });
      handleFocusZone(zone);
    },
    [handleFocusZone],
  );

  const handleSelectCluster = useCallback((cluster: CommunityDangerCluster | null) => {
    setSelectedClusterId(cluster?.clusterId ?? null);
    if (cluster) {
      setEditorSession(null);
      setSidebarTab('reports');
      setFlyTarget({ lat: cluster.centerLat, lng: cluster.centerLng, zoom: 15, seq: Date.now() });
    }
  }, []);

  const handlePromoteCluster = useCallback(
    (cluster: CommunityDangerCluster, primaryReportId: string) => {
      setEditorError(null);
      setShapeType('circle');
      setEditorSeverity('high_risk');
      setPolygonCoords([]);
      setCircleCenter({ lat: cluster.centerLat, lng: cluster.centerLng });
      setCircleRadiusMeters(Math.min(20_000, Math.max(50, Math.round(cluster.radiusMeters))));
      setSidebarTab('reports');
      setEditorSession({
        mode: 'promote',
        editingZone: null,
        promotingCluster: cluster,
        promotingReportId: primaryReportId,
      });
      setFlyTarget({ lat: cluster.centerLat, lng: cluster.centerLng, zoom: 15, seq: Date.now() });
    },
    [],
  );

  const handleDismissCluster = async (primaryReportId: string) => {
    try {
      const res = await dismissMutation.mutateAsync({ reportId: primaryReportId, dismissCluster: true });
      setSelectedClusterId(null);
      showNotification(
        res.dismissedCount > 1
          ? `Se descartaron ${res.dismissedCount} reportes comunitarios.`
          : 'Reporte comunitario descartado.',
      );
    } catch (error) {
      showNotification(extractApiErrorMessage(error, 'No se pudo descartar el reporte.'), 'error');
    }
  };

  const handleToggleZone = async (zone: RedZone) => {
    setTogglingZoneId(zone.id);
    try {
      const updated = await toggleMutation.mutateAsync({ id: zone.id, isActive: !zone.isActive });
      showNotification(
        updated.isActive ? `Zona "${updated.name}" activada.` : `Zona "${updated.name}" desactivada.`,
      );
    } catch (error) {
      showNotification(extractApiErrorMessage(error, 'No se pudo cambiar el estado de la zona.'), 'error');
    } finally {
      setTogglingZoneId(null);
    }
  };

  const handleConfirmDeleteZone = async () => {
    if (!zonePendingDelete) return;
    const target = zonePendingDelete;
    try {
      await deleteMutation.mutateAsync(target.id);
      if (editorSession?.editingZone?.id === target.id) {
        closeEditor();
      }
      setZonePendingDelete(null);
      showNotification(`Zona Roja "${target.name}" eliminada.`);
    } catch (error) {
      showNotification(extractApiErrorMessage(error, 'No se pudo eliminar la Zona Roja.'), 'error');
    }
  };

  const handleSubmitEditor = async (result: RedZoneEditorSubmitResult) => {
    setEditorError(null);
    try {
      if (result.mode === 'create') {
        const created = await createMutation.mutateAsync(result.createPayload);
        showNotification(`Zona Roja "${created.name}" creada correctamente.`);
        closeEditor();
        setSidebarTab('zones');
        return;
      }

      if (result.mode === 'edit' && result.zoneId) {
        const updated = await updateMutation.mutateAsync({
          id: result.zoneId,
          payload: result.createPayload,
        });
        showNotification(`Zona Roja "${updated.name}" actualizada.`);
        closeEditor();
        setSidebarTab('zones');
        return;
      }

      if (result.mode === 'promote' && result.promoteReportId) {
        const cluster = editorSession?.promotingCluster;
        const centerUnchanged =
          result.shapeType === 'circle' &&
          cluster != null &&
          circleCenter != null &&
          Math.abs(circleCenter.lat - cluster.centerLat) < 0.0002 &&
          Math.abs(circleCenter.lng - cluster.centerLng) < 0.0002;

        if (centerUnchanged && result.promotePayload) {
          const promoted = await promoteMutation.mutateAsync({
            reportId: result.promoteReportId,
            payload: result.promotePayload,
          });
          showNotification(
            `Zona "${promoted.redZone.name}" promovida a oficial (${promoted.promotedReportsCount} reporte/s vinculados).`,
          );
        } else {
          // Operator customized shape (polygon or moved circle center): create official zone and close cluster
          const created = await createMutation.mutateAsync({
            ...result.createPayload,
            source: 'community_promoted',
          });
          await dismissMutation.mutateAsync({ reportId: result.promoteReportId, dismissCluster: true });
          showNotification(`Zona "${created.name}" promovida a oficial con geometría personalizada.`);
        }

        setSelectedClusterId(null);
        closeEditor();
        setSidebarTab('zones');
      }
    } catch (error) {
      const message = extractApiErrorMessage(error, 'No se pudo guardar la Zona Roja.');
      setEditorError(message);
      showNotification(message, 'error');
    }
  };

  const handleToggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
        setIsFullscreen(false);
      }
    };
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [isFullscreen]);

  const handleCircleChange = useCallback((center: LatLngPoint, radiusMeters: number) => {
    setCircleCenter(center);
    setCircleRadiusMeters(radiusMeters);
  }, []);

  const mapEditorProps = useMemo<LiveMapEditorProps>(
    () => ({
      active: Boolean(editorSession) && !isFullscreen,
      shapeType,
      severity: editorSeverity,
      polygonCoords,
      circleCenter,
      circleRadiusMeters,
      onPolygonChange: setPolygonCoords,
      onCircleChange: handleCircleChange,
    }),
    [editorSession, isFullscreen, shapeType, editorSeverity, polygonCoords, circleCenter, circleRadiusMeters, handleCircleChange],
  );

  const isEditorSubmitting =
    createMutation.isPending || updateMutation.isPending || promoteMutation.isPending;

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[9999] w-screen h-screen bg-black p-0 m-0 overflow-hidden'
          : 'flex flex-col gap-4 h-[calc(100vh-5rem)] min-h-[640px] pb-2 transition-all duration-300'
      }
    >
      {/* Toast de notificación flotante */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-[1000] px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border-emerald-500/40'
              : 'bg-red-950 text-red-200 border-red-500/40'
          }`}
        >
          <span>{notification.text}</span>
        </div>
      )}

      {/* Barra superior de métricas KPI (solo visible en modo normal) */}
      {!isFullscreen && (
        <LiveMapKpiBar
          metrics={metrics}
          lastUpdated={lastUpdated}
          activeFilter={filterStatus}
          onFilterChange={setFilterStatus}
          onRefresh={handleRefreshAll}
        />
      )}

      {/* Canvas principal: En modo TV ocupa 100% de la pantalla sin paneles ni márgenes */}
      <div
        className={
          isFullscreen
            ? 'w-full h-full'
            : 'relative flex-1 flex flex-col lg:flex-row gap-4 min-h-0 overflow-hidden'
        }
      >
        {/* Mapa interactivo */}
        <div className="flex-1 w-full h-full min-h-[350px]">
          <LiveMapCanvas
            features={features}
            filterStatus={filterStatus}
            onFilterStatusChange={setFilterStatus}
            onSelectTrip={(id) => setSelectedTripDetailId(id)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
            redZones={redZones}
            dangerClusters={dangerClusters}
            editingZoneId={editorSession?.editingZone?.id ?? null}
            selectedClusterId={selectedClusterId}
            externalFlyTarget={flyTarget}
            onSelectZone={handleStartEditZone}
            onSelectCluster={handleSelectCluster}
            editor={mapEditorProps}
          />
        </div>

        {/* Panel lateral derecho: Editor de Zona Roja o Panel con tabs (Viajes / Zonas / Reportes) */}
        {!isFullscreen &&
          (editorSession ? (
            <RedZoneEditorDrawer
              mode={editorSession.mode}
              editingZone={editorSession.editingZone}
              promotingCluster={editorSession.promotingCluster}
              promotingReportId={editorSession.promotingReportId}
              shapeType={shapeType}
              polygonCoords={polygonCoords}
              circleCenter={circleCenter}
              circleRadiusMeters={circleRadiusMeters}
              isSubmitting={isEditorSubmitting}
              errorMessage={editorError}
              onShapeTypeChange={setShapeType}
              onSeverityChange={setEditorSeverity}
              onUndoVertex={() => setPolygonCoords((prev) => prev.slice(0, -1))}
              onClearGeometry={() => {
                setPolygonCoords([]);
                setCircleCenter(null);
              }}
              onCircleRadiusChange={setCircleRadiusMeters}
              onSubmit={handleSubmitEditor}
              onRequestDelete={setZonePendingDelete}
              onCancel={closeEditor}
            />
          ) : (
            <RedZonesSidebarPanel
              activeTab={sidebarTab}
              onTabChange={setSidebarTab}
              trips={activeTrips}
              onSelectTrip={(id) => setSelectedTripDetailId(id)}
              onOpenManualAssign={handleOpenManualAssign}
              onExpandRadius={handleExpandRadius}
              isExpandingRadiusTripId={expandingTripId}
              zones={redZones}
              isLoadingZones={redZonesQuery.isLoading}
              onCreateZone={handleStartCreateZone}
              onEditZone={handleStartEditZone}
              onFocusZone={handleFocusZone}
              onToggleZone={handleToggleZone}
              togglingZoneId={togglingZoneId}
              onRequestDeleteZone={setZonePendingDelete}
              clusters={dangerClusters}
              reports={dangerReports}
              isLoadingReports={dangerReportsQuery.isLoading}
              selectedCluster={selectedCluster}
              onSelectCluster={handleSelectCluster}
              onPromoteCluster={handlePromoteCluster}
              onDismissCluster={handleDismissCluster}
              isDismissingReport={dismissMutation.isPending}
            />
          ))}
      </div>

      {/* Modal de confirmación de eliminación de Zona Roja */}
      {zonePendingDelete && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-red-zone-title"
        >
          <div className="tb-admin-card w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 id="delete-red-zone-title" className="text-base font-bold text-gray-900 dark:text-white">
                  Eliminar Zona Roja
                </h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  ¿Confirmás eliminar permanentemente la zona <strong>{zonePendingDelete.name}</strong>? Si solo querés
                  pausarla temporalmente, podés desactivarla desde el interruptor sin perder su perímetro.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setZonePendingDelete(null)}
                className="rounded-lg border border-gray-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={handleConfirmDeleteZone}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  'Eliminar definitivamente'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para asignación manual */}
      <ManualAssignModal
        trip={selectedTripForModal}
        isOpen={Boolean(selectedTripForModal)}
        onClose={() => setSelectedTripForModal(null)}
        availableDrivers={allFeatures}
        onAssign={handleConfirmAssign}
        isLoading={manualAssignMutation.isPending}
      />

      {/* Drawer de detalle de viaje cuando se clickea uno */}
      {selectedTripDetailId && (
        <TripDetailDrawer
          tripId={selectedTripDetailId}
          onClose={() => setSelectedTripDetailId(null)}
        />
      )}
    </div>
  );
};
