import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { isAxiosError } from 'axios';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import {
  VEHICLE_CHANGE_STATUS_META,
  VEHICLE_CHANGE_STATUSES,
  type RejectVehicleChangePayload,
  type VehicleChangeRequestItem,
  type VehicleChangeRequestStatus,
} from '../../core/vehicleChanges/interfaces/vehicle-change.interface';
import { useVehicleChangeMutations, useVehicleChangeRequests } from './hooks/useVehicleChanges';
import { VehicleComparisonCard } from './components/VehicleComparisonCard';
import { VehicleChangeDocsGrid } from './components/VehicleChangeDocsGrid';
import {
  ApproveVehicleChangeModal,
  RejectVehicleChangeModal,
} from './components/VehicleChangeActionModals';

function isDriverActiveTripError(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const data = error.response?.data as
    | { code?: string; error?: { code?: string }; message?: string }
    | undefined;
  const code = data?.code ?? data?.error?.code;
  if (code === 'DRIVER_HAS_ACTIVE_TRIP') return true;
  const msg = (data?.message ?? '').toLowerCase();
  return error.response?.status === 409 && msg.includes('viaje en curso');
}

function formatRequestDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function VehicleChangesScreen() {
  const [statusFilter, setStatusFilter] = useState<VehicleChangeRequestStatus>('pending');
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Action modal state
  const [approvingRequest, setApprovingRequest] = useState<VehicleChangeRequestItem | null>(null);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [isActiveTripConflict, setIsActiveTripConflict] = useState(false);

  const [rejectingRequest, setRejectingRequest] = useState<VehicleChangeRequestItem | null>(null);
  const [rejectError, setRejectError] = useState<string | null>(null);

  const listQuery = useVehicleChangeRequests({ status: statusFilter, page, limit: 20 });
  const pendingCountQuery = useVehicleChangeRequests({ status: 'pending', page: 1, limit: 1 });
  const { approveMutation, rejectMutation } = useVehicleChangeMutations();

  const requests = useMemo(() => listQuery.data?.data ?? [], [listQuery.data]);
  const pagination = listQuery.data?.pagination ?? { page: 1, pageSize: 20, totalCount: 0, totalPages: 0 };
  const pendingTotal = pendingCountQuery.data?.pagination.totalCount ?? 0;

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((item) => {
      const driverName = item.driver.fullName.toLowerCase();
      const newPlate = item.requestedVehicle.plate.toLowerCase();
      const curPlate = item.currentActiveVehicle?.plate.toLowerCase() ?? '';
      const model = `${item.requestedVehicle.brand} ${item.requestedVehicle.model}`.toLowerCase();
      return (
        driverName.includes(q) ||
        newPlate.includes(q) ||
        curPlate.includes(q) ||
        model.includes(q)
      );
    });
  }, [requests, searchTerm]);

  const selectedRequest = useMemo(() => {
    if (filteredRequests.length === 0) return null;
    if (selectedVehicleId) {
      const found = filteredRequests.find((r) => r.vehicleId === selectedVehicleId);
      if (found) return found;
    }
    return filteredRequests[0];
  }, [filteredRequests, selectedVehicleId]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4500);
  };

  const handleStatusChange = (nextStatus: VehicleChangeRequestStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
    setSelectedVehicleId(null);
  };

  const handleOpenApprove = (item: VehicleChangeRequestItem) => {
    setApproveError(null);
    setIsActiveTripConflict(false);
    setApprovingRequest(item);
  };

  const handleConfirmApprove = async () => {
    if (!approvingRequest) return;
    setApproveError(null);
    setIsActiveTripConflict(false);
    try {
      await approveMutation.mutateAsync({
        vehicleId: approvingRequest.vehicleId,
        driverId: approvingRequest.driver.id,
      });
      showToast(
        `Cambio aprobado: ${approvingRequest.requestedVehicle.brand} ${approvingRequest.requestedVehicle.model} (${approvingRequest.requestedVehicle.plate.toUpperCase()}) ya está activo.`,
      );
      setApprovingRequest(null);
    } catch (error) {
      const activeTrip = isDriverActiveTripError(error);
      setIsActiveTripConflict(activeTrip);
      const msg = extractApiErrorMessage(
        error,
        'No se pudo aprobar el cambio de vehículo. Intentá nuevamente.',
      );
      setApproveError(msg);
      if (!activeTrip) {
        showToast(msg, 'error');
      }
    }
  };

  const handleOpenReject = (item: VehicleChangeRequestItem) => {
    setRejectError(null);
    setRejectingRequest(item);
  };

  const handleConfirmReject = async (payload: RejectVehicleChangePayload) => {
    if (!rejectingRequest) return;
    setRejectError(null);
    try {
      await rejectMutation.mutateAsync({
        vehicleId: rejectingRequest.vehicleId,
        driverId: rejectingRequest.driver.id,
        payload,
      });
      showToast(
        `Solicitud de ${rejectingRequest.driver.fullName || 'conductor'} rechazada. La unidad actual sigue activa.`,
      );
      setRejectingRequest(null);
    } catch (error) {
      const msg = extractApiErrorMessage(
        error,
        'No se pudo rechazar la solicitud. Verificá los datos e intentá nuevamente.',
      );
      setRejectError(msg);
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Toast notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-[1050] px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border ${
            notification.type === 'success'
              ? 'bg-emerald-950 text-emerald-200 border-emerald-500/40'
              : 'bg-red-950 text-red-200 border-red-500/40'
          }`}
        >
          <span>{notification.text}</span>
        </div>
      )}

      {/* Header + Filter Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Cambios de vehículo
            </h1>
            {pendingTotal > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-champagne-gold/20 border border-champagne-gold/40 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-champagne-gold">
                {pendingTotal} {pendingTotal === 1 ? 'pendiente' : 'pendientes'}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Auditá solicitudes de recambio de unidad, compará vehículos lado a lado y revisá los 3 documentos con asistencia IA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status segmented pill */}
          <div className="tb-admin-pill inline-flex items-center gap-1 rounded-full p-1">
            {VEHICLE_CHANGE_STATUSES.map((st) => {
              const meta = VEHICLE_CHANGE_STATUS_META[st];
              const isActive = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white dark:bg-white/[0.12] text-gray-900 dark:text-champagne-gold shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  <span>{meta.pluralLabel}</span>
                  {st === 'pending' && pendingTotal > 0 && (
                    <span className="text-[10px] font-bold opacity-80">({pendingTotal})</span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              void listQuery.refetch();
              void pendingCountQuery.refetch();
            }}
            disabled={listQuery.isFetching}
            className="tb-btn-rhodium inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${listQuery.isFetching ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {/* Error state */}
      {listQuery.isError && (
        <div className="tb-admin-card rounded-2xl p-6 border-red-300/60 dark:border-red-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                No pudimos cargar las solicitudes de cambio de vehículo
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {extractApiErrorMessage(listQuery.error, 'Error de conexión con el servidor.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void listQuery.refetch()}
            className="tb-btn-electrum rounded-full px-4 py-2 text-xs font-bold"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Main Master-Detail Content */}
      {!listQuery.isError && (
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Left column: Requests queue */}
          <section className="tb-admin-card w-full lg:w-[340px] xl:w-[370px] flex-shrink-0 rounded-2xl overflow-hidden flex flex-col">
            <div className="p-3.5 border-b border-gray-200 dark:border-white/10">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por chofer, patente o modelo..."
                  className="w-full rounded-full border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/[0.04] pl-8 pr-3.5 py-2 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-champagne-gold focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-white/[0.06] max-h-[68vh] overflow-y-auto scrollbar-thin">
              {listQuery.isLoading ? (
                <div className="p-4 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-xl bg-gray-100 dark:bg-white/[0.04] animate-pulse" />
                  ))}
                </div>
              ) : filteredRequests.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center space-y-2.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-100/80 dark:bg-white/[0.04] text-gray-400">
                    <Car className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    Sin solicitudes {VEHICLE_CHANGE_STATUS_META[statusFilter].pluralLabel.toLowerCase()}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 max-w-[220px]">
                    {searchTerm
                      ? 'Ninguna solicitud coincide con tu búsqueda.'
                      : 'Cuando un conductor solicite cambiar su unidad desde la app, aparecerá acá.'}
                  </p>
                </div>
              ) : (
                filteredRequests.map((item) => {
                  const isSelected = selectedRequest?.vehicleId === item.vehicleId;
                  const hasAlerts = item.aiAlerts.length > 0;
                  const allHaveAi =
                    item.documents.length >= 3 &&
                    item.documents.every((d) => d.aiValidation && d.aiValidation.status !== 'skipped');

                  return (
                    <button
                      key={item.vehicleId}
                      type="button"
                      onClick={() => setSelectedVehicleId(item.vehicleId)}
                      className={`w-full text-left p-3.5 transition-colors space-y-1.5 ${
                        isSelected
                          ? 'bg-amber-50/80 dark:bg-champagne-gold/[0.08] border-l-2 border-champagne-gold'
                          : 'hover:bg-gray-50/80 dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                          {item.driver.fullName || 'Conductor sin nombre'}
                        </span>
                        {hasAlerts ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                            <AlertTriangle className="w-3 h-3" />
                            {item.aiAlerts.length}
                          </span>
                        ) : allHaveAi ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                            <Sparkles className="w-3 h-3" />
                            IA OK
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-gray-600 dark:text-gray-300">
                        <span>{item.currentActiveVehicle?.plate.toUpperCase() ?? '—'}</span>
                        <ArrowRight className="w-3 h-3 text-champagne-gold shrink-0" />
                        <span className="font-bold text-gray-900 dark:text-champagne-gold">
                          {item.requestedVehicle.plate.toUpperCase()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                        <span className="truncate">
                          {item.requestedVehicle.brand} {item.requestedVehicle.model} {item.requestedVehicle.year}
                        </span>
                        <span className="shrink-0 text-[10px]">
                          {formatRequestDate(item.requestedVehicle.createdAt).split(',')[0]}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="p-3 border-t border-gray-200 dark:border-white/10 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <span>
                  Pág. {pagination.page} de {pagination.totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-35"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-35"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Right column: Side-by-side detail + 3 documents */}
          <section className="flex-1 w-full min-w-0 space-y-5">
            {listQuery.isLoading ? (
              <div className="tb-admin-card rounded-2xl p-8 h-[420px] animate-pulse" />
            ) : !selectedRequest ? (
              <div className="tb-admin-card rounded-2xl p-12 text-center space-y-2">
                <Car className="w-8 h-8 mx-auto text-gray-400" />
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Seleccioná una solicitud para auditar
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Acá vas a ver la comparativa entre la unidad actual y la nueva junto con los 3 papeles requeridos.
                </p>
              </div>
            ) : (
              <>
                {/* Driver + Decision bar */}
                <div className="tb-admin-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-bold text-gray-900 dark:text-white truncate">
                        {selectedRequest.driver.fullName || 'Conductor sin nombre'}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          VEHICLE_CHANGE_STATUS_META[statusFilter].textClass
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${VEHICLE_CHANGE_STATUS_META[statusFilter].dotClass}`}
                        />
                        {VEHICLE_CHANGE_STATUS_META[statusFilter].label}
                      </span>
                      <Link
                        to={`/conductores/${selectedRequest.driver.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-champagne-gold hover:underline"
                      >
                        Ver legajo
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                      {selectedRequest.driver.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" />
                          {selectedRequest.driver.phone}
                        </span>
                      )}
                      {selectedRequest.driver.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5" />
                          {selectedRequest.driver.email}
                        </span>
                      )}
                      <span>Solicitado: {formatRequestDate(selectedRequest.requestedVehicle.createdAt)}</span>
                    </div>
                  </div>

                  {selectedRequest.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenReject(selectedRequest)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        Rechazar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenApprove(selectedRequest)}
                        className="tb-btn-electrum inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Aprobar cambio
                      </button>
                    </div>
                  )}
                </div>

                {/* Rejection reason banner when viewing rejected requests */}
                {selectedRequest.status === 'rejected' && selectedRequest.requestedVehicle.rejectionReason && (
                  <div className="rounded-2xl border border-red-300/70 dark:border-red-500/35 bg-red-50/80 dark:bg-red-500/10 p-4 flex items-start gap-3">
                    <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold text-red-800 dark:text-red-200 block">Motivo del rechazo</span>
                      <p className="text-red-700 dark:text-red-300 mt-0.5">
                        {selectedRequest.requestedVehicle.rejectionReason}
                      </p>
                    </div>
                  </div>
                )}

                {/* Side-by-side Vehicle Comparison */}
                <VehicleComparisonCard
                  currentVehicle={selectedRequest.currentActiveVehicle}
                  requestedVehicle={selectedRequest.requestedVehicle}
                />

                {/* 3 Required Documents + AI Validation */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                        Documentación requerida de la nueva unidad
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Título / Cédula, ITV / RTO y Póliza de Seguro con pre-validación IA.
                      </p>
                    </div>
                    {selectedRequest.aiAlerts.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {selectedRequest.aiAlerts.length}{' '}
                        {selectedRequest.aiAlerts.length === 1 ? 'alerta IA' : 'alertas IA'}
                      </span>
                    )}
                  </div>

                  <VehicleChangeDocsGrid
                    documents={selectedRequest.documents}
                    requestedPlate={selectedRequest.requestedVehicle.plate}
                  />
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Confirmation Modals */}
      <ApproveVehicleChangeModal
        request={approvingRequest}
        isSubmitting={approveMutation.isPending}
        errorMessage={approveError}
        isActiveTripConflict={isActiveTripConflict}
        onConfirm={handleConfirmApprove}
        onClose={() => {
          setApprovingRequest(null);
          setApproveError(null);
          setIsActiveTripConflict(false);
        }}
      />

      <RejectVehicleChangeModal
        request={rejectingRequest}
        isSubmitting={rejectMutation.isPending}
        errorMessage={rejectError}
        onConfirm={handleConfirmReject}
        onClose={() => {
          setRejectingRequest(null);
          setRejectError(null);
        }}
      />
    </div>
  );
}
