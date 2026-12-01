import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDriverDetail } from './hooks/useDriverDetail';
import { DriverDetailSkeleton } from './components/DriverDetail/DriverDetailSkeleton';
import { DocumentCard } from './components/DriverDetail/DocumentCard';
import { RejectionModal } from './components/DriverDetail/RejectionModal';
import { GracePeriodModal } from './components/DriverDetail/GracePeriodModal';
import { DriverWalletCard } from './components/DriverDetail/DriverWalletCard';
import { DriverReviewsCard } from './components/DriverDetail/DriverReviewsCard';
import { ArrowLeft, Calendar, CalendarClock, MapPin, AlertTriangle, Check, X, Lock, CheckCircle2, Sparkles, Clock } from 'lucide-react';
import { format, differenceInYears, isAfter, isBefore } from 'date-fns';
import { es } from 'date-fns/locale';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import { Button, Input, Badge, Card, CardHeader, CardTitle } from '../components/common';
import type { DriverMeeting } from '../../core/drivers/interfaces/driver-detail.interface';

const getApprovalStatusConfig = (status: string) => {
  switch (status) {
    case 'approved':
      return {
        label: 'Aprobado y habilitado',
        badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25',
        dot: 'bg-emerald-500',
      };
    case 'rejected':
      return {
        label: 'Rechazado',
        badge: 'bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/25',
        dot: 'bg-red-500',
      };
    case 'suspended_documents':
      return {
        label: 'Suspendido por documentación',
        badge: 'bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/25',
        dot: 'bg-red-500',
      };
    case 'suspended':
      return {
        label: 'Suspendido',
        badge: 'bg-gray-500/10 text-gray-700 dark:text-gray-300 border border-gray-500/25',
        dot: 'bg-gray-400',
      };
    case 'pending':
    default:
      return {
        label: 'Pendiente de aprobación',
        badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/25',
        dot: 'bg-amber-500',
      };
  }
};

const getMeetingStatusConfig = (status?: DriverMeeting['status']) => {
  switch (status) {
    case 'completed':
      return {
        label: 'Realizada',
        cardTitle: 'Reunión presencial realizada',
        badgeVariant: 'success' as const,
        description: 'La reunión presencial fue completada con éxito.',
      };
    case 'confirmed':
      return {
        label: 'Confirmada',
        cardTitle: 'Reunión confirmada',
        badgeVariant: 'purple' as const,
        description: 'El conductor confirmó su asistencia para esta fecha y lugar.',
      };
    case 'reschedule_requested':
      return {
        label: 'Reprogramación solicitada',
        cardTitle: 'Reprogramación solicitada',
        badgeVariant: 'warning' as const,
        description: 'El conductor solicitó reprogramar la reunión a otra fecha.',
      };
    case 'no_show':
      return {
        label: 'No asistió',
        cardTitle: 'No asistió a la reunión',
        badgeVariant: 'danger' as const,
        description: 'El conductor no asistió a la reunión presencial acordada.',
      };
    case 'cancelled':
      return {
        label: 'Cancelada',
        cardTitle: 'Reunión cancelada',
        badgeVariant: 'default' as const,
        description: 'La reunión presencial fue cancelada.',
      };
    case 'proposed':
    default:
      return {
        label: 'Propuesta enviada',
        cardTitle: 'Reunión propuesta al conductor',
        badgeVariant: 'gold' as const,
        description: 'Propuesta enviada al conductor. Esperando confirmación en su app.',
      };
  }
};

type ReviewableDocument = {
  status: string;
  expiresAt?: string;
  graceUntil?: string | null;
};

const hasActiveGrace = (doc: ReviewableDocument): boolean =>
  Boolean(doc.graceUntil && isAfter(new Date(doc.graceUntil), new Date()));

const isDocCleared = (doc: ReviewableDocument): boolean =>
  doc.status === 'approved' || hasActiveGrace(doc);

export const DriverDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { detailQuery, documentMutation, gracePeriodMutation, statusMutation, scheduleMutation, finalizeMeetingMutation, rescheduleMutation } = useDriverDetail(id!);

  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectingApp, setRejectingApp] = useState(false);
  const [gracePeriodDoc, setGracePeriodDoc] = useState<{
    id: string;
    title: string;
    graceUntil?: string | null;
  } | null>(null);

  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingLocation, setMeetingLocation] = useState('Oficina Transfer Black - Av. Colón 856, piso 4');

  if (detailQuery.isLoading) {
    return (
      <div className="w-full">
        <DriverDetailSkeleton />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="w-full flex flex-col items-center justify-center min-h-[400px]">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Error al cargar el expediente</h2>
        <button onClick={() => navigate('/conductores')} className="mt-4 text-[#D4AF37] hover:underline">
          Volver a la lista
        </button>
      </div>
    );
  }

  const { driverProfile, personalData, vehicles, driverDocuments = [], vehicleDocuments = [], latestMeeting } = detailQuery.data;

  const approvalConfig = getApprovalStatusConfig(driverProfile.approvalStatus);
  const meetingConfig = getMeetingStatusConfig(latestMeeting?.status);

  const allDocuments = [...driverDocuments, ...vehicleDocuments];
  const allDocsApproved = allDocuments.length > 0 && allDocuments.every(isDocCleared);
  const pendingDocsCount = allDocuments.filter((d) => !isDocCleared(d)).length;
  const graceDocsCount = allDocuments.filter(hasActiveGrace).length;

  const handleApproveDocument = (docId: string) => {
    documentMutation.mutate({ docId, status: 'approved' });
  };

  const handleApproveApplication = () => {
    statusMutation.mutate({ status: 'approved' });
  };

  const handleScheduleMeeting = () => {
    if (!allDocsApproved) {
      alert(`Debés aprobar primero toda la documentación (${pendingDocsCount} pendiente${pendingDocsCount > 1 ? 's' : ''}) para poder agendar una reunión presencial.`);
      return;
    }
    if (!meetingDate || !meetingTime || !meetingLocation) {
      alert('Completá fecha, hora y lugar');
      return;
    }
    const scheduledAt = new Date(`${meetingDate}T${meetingTime}`).toISOString();
    scheduleMutation.mutate({ scheduledAt, location: meetingLocation });
  };

  const handleRescheduleMeeting = () => {
    if (!meetingDate || !meetingTime || !meetingLocation) {
      alert('Completá fecha, hora y lugar para la nueva reunión');
      return;
    }
    const scheduledAt = new Date(`${meetingDate}T${meetingTime}`).toISOString();
    rescheduleMutation.mutate({ meetingId: latestMeeting!.id, scheduledAt, location: meetingLocation });
  };

  const hasExpiredDocs = allDocuments.some(
    (doc) => doc.expiresAt && isBefore(new Date(doc.expiresAt), new Date()) && !hasActiveGrace(doc),
  );

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Back Button */}
      <button onClick={() => navigate('/conductores')} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 dark:text-white/70 dark:hover:text-white transition-colors w-max">
        <ArrowLeft size={16} /> Volver a conductores
      </button>

      {/* Banner Documentación 100% Aprobada */}
      {allDocsApproved && !hasExpiredDocs && (
        <div className="bg-emerald-50/90 dark:bg-emerald-500/10 border border-emerald-200/90 dark:border-emerald-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-in fade-in transition-all">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                ¡Documentación 100% Aprobada!
                <span className="text-[10px] font-semibold bg-emerald-600 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Verificado
                </span>
              </h3>
              <p className="text-[12px] text-emerald-800/90 dark:text-emerald-300/90 mt-0.5">
                Todos los documentos personales y del vehículo están validados. El formulario de reunión presencial ha sido desbloqueado.
              </p>
            </div>
          </div>
          <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs">
            <Sparkles className="w-3.5 h-3.5" /> Habilitado para Reunión
          </span>
        </div>
      )}

      {hasExpiredDocs && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-md p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-[13px] font-medium text-red-800 dark:text-red-400">
            Atención: Hay documentos vencidos sin prórroga activa. Revisá las tarjetas resaltadas en rojo.
          </p>
        </div>
      )}

      {!hasExpiredDocs && graceDocsCount > 0 && (
        <div className="bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/90 dark:border-amber-500/30 rounded-md p-4 flex items-center gap-3">
          <CalendarClock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-[13px] font-medium text-amber-900 dark:text-amber-200">
            {graceDocsCount === 1
              ? '1 documento opera con plazo de gracia activo.'
              : `${graceDocsCount} documentos operan con plazo de gracia activo.`}{' '}
            El flujo de reunión presencial y aprobación permanece habilitado mientras el conductor renueva la documentación.
          </p>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

        {/* LEFT COLUMN - Data */}
        <div className="xl:col-span-2 flex flex-col gap-4">

          {/* Header Profile */}
          <div className="bg-white dark:bg-obsidian border border-gray-200 dark:border-white/10 rounded-md p-6 flex flex-col md:flex-row items-start md:items-center gap-6 shadow-sm dark:shadow-none transition-colors">
            <div className="w-20 h-20 bg-[#F3E8C1] dark:bg-[#D4AF37] rounded-md flex items-center justify-center text-[#9A7D3A] dark:text-obsidian text-2xl font-bold uppercase shrink-0">
              {personalData?.fullName ? personalData.fullName.substring(0, 2) : ''}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h1 className="text-xl font-medium text-gray-900 dark:text-white">{personalData?.fullName || ''}</h1>
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium tracking-wide uppercase select-none cursor-default ${approvalConfig.badge}`}
                  title="Estado del legajo del conductor"
                >
                  <span className={`w-2 h-2 rounded-full ${approvalConfig.dot}`} />
                  <span>Estado: {approvalConfig.label}</span>
                </div>
                {latestMeeting && (
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium select-none cursor-default bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20"
                    title={`Reunión: ${meetingConfig.label}`}
                  >
                    <Calendar className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                    <span>Reunión {format(new Date(latestMeeting.scheduledAt), "dd/MM HH:mm")} • {meetingConfig.label}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 mt-4">
                <div>
                  <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">DNI</p>
                  <p className="text-gray-800 dark:text-white/90 text-[13px]">{personalData.documentNumber}</p>
                </div>
                <div>
                  <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Fecha de nacimiento</p>
                  <p className="text-gray-800 dark:text-white/90 text-[13px]">
                    {personalData.birthDate ? `${format(new Date(personalData.birthDate), 'dd/MM/yyyy')} - ${differenceInYears(new Date(), new Date(personalData.birthDate))} años` : '-'}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Teléfono</p>
                  <p className="text-gray-800 dark:text-white/90 text-[13px]">{personalData.phoneE164}</p>
                </div>
                {personalData.addressText && (
                  <div>
                    <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Domicilio</p>
                    <p className="text-gray-800 dark:text-white/90 text-[13px] leading-tight pr-4">{personalData.addressText}</p>
                  </div>
                )}
                {personalData.email && (
                  <div>
                    <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Correo</p>
                    <p className="text-gray-800 dark:text-white/90 text-[13px]">{personalData.email}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DriverReviewsCard key={driverProfile.id} driverId={driverProfile.id} />

          {/* Documentación Personal */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>Documentación personal</CardTitle>
                <Badge variant="success">
                  {driverDocuments.filter(isDocCleared).length} de {driverDocuments.length} habilitados
                </Badge>
              </div>
            </CardHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {driverDocuments.map(doc => (
                <DocumentCard
                  key={doc.id}
                  {...doc}
                  onApprove={handleApproveDocument}
                  onReject={setRejectingDocId}
                  onGrantGracePeriod={(docId, title, graceUntil) => setGracePeriodDoc({ id: docId, title, graceUntil })}
                  isUpdating={
                    (documentMutation.isPending && documentMutation.variables?.docId === doc.id) ||
                    (gracePeriodMutation.isPending && gracePeriodMutation.variables?.docId === doc.id)
                  }
                />
              ))}
            </div>
          </Card>

          {/* Vehículo Declarado */}
          {vehicles.map(vehicle => (
            <Card key={vehicle.id}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CardTitle>Vehículo declarado</CardTitle>
                  <Badge variant="success">
                    {vehicleDocuments.filter(isDocCleared).length} de {vehicleDocuments.length} habilitados
                  </Badge>
                </div>
              </CardHeader>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5 pb-5 border-b border-gray-100 dark:border-white/5">
                <div>
                  <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Patente</p>
                  <p className="text-gray-800 dark:text-white/90 text-[13px] font-medium">{vehicle.plate}</p>
                </div>
                <div>
                  <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Marca</p>
                  <p className="text-gray-800 dark:text-white/90 text-[13px]">{vehicle.brand}</p>
                </div>
                <div>
                  <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Modelo</p>
                  <p className="text-gray-800 dark:text-white/90 text-[13px]">{vehicle.model} {vehicle.year}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vehicleDocuments.map(doc => (
                  <DocumentCard
                    key={doc.id}
                    {...doc}
                    onApprove={handleApproveDocument}
                    onReject={setRejectingDocId}
                    onGrantGracePeriod={(docId, title, graceUntil) => setGracePeriodDoc({ id: docId, title, graceUntil })}
                    isUpdating={
                      (documentMutation.isPending && documentMutation.variables?.docId === doc.id) ||
                      (gracePeriodMutation.isPending && gracePeriodMutation.variables?.docId === doc.id)
                    }
                  />
                ))}
              </div>
            </Card>
          ))}
        </div>

        {/* RIGHT COLUMN - Sidebar */}
        <div className="flex flex-col gap-6">

          {/* Panel de Decisión */}
          <div className="flex flex-col gap-2">

            {driverProfile.approvalStatus === 'pending' ? (
              <div className="flex flex-col gap-2.5">
                {/* Banner de Error Backend (si ocurre) */}
                {statusMutation.isError && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg p-3 text-[12px] text-red-700 dark:text-red-300 flex items-start gap-2 animate-in fade-in">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-800 dark:text-red-200">Rechazado por el servidor:</p>
                      <p className="text-[11px] mt-0.5 text-red-700 dark:text-red-300">
                        {extractApiErrorMessage(statusMutation.error, 'No se cumplen las condiciones para aprobar.')}
                      </p>
                    </div>
                  </div>
                )}

                <Button
                  variant="primary"
                  fullWidth
                  leftIcon={<Check className="w-4 h-4 stroke-[2.5]" />}
                  isLoading={statusMutation.isPending}
                  onClick={handleApproveApplication}
                >
                  Aprobar y habilitar
                </Button>
                <Button
                  variant="dangerOutline"
                  fullWidth
                  leftIcon={<X className="w-4 h-4 stroke-[2.5]" />}
                  disabled={statusMutation.isPending}
                  onClick={() => setRejectingApp(true)}
                >
                  Rechazar postulación
                </Button>

                {/* Requisitos para Habilitar (Abajo de los botones) */}
                <div className="mt-1 bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 rounded-xl p-3 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <p className="font-semibold text-[11px] tracking-wide uppercase">
                      Atención: requisitos para habilitar
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-1 text-[11px] border-t border-amber-200/60 dark:border-amber-500/15">
                    <div className="flex items-center gap-2">
                      {allDocsApproved ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                          <X className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      <span className={allDocsApproved ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-amber-900/90 dark:text-amber-300/90"}>
                        {allDocsApproved
                          ? graceDocsCount > 0
                            ? `Documentación habilitada (${graceDocsCount} con prórroga)`
                            : "Todos los documentos aprobados"
                          : `Faltan habilitar ${pendingDocsCount} documento(s)`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {latestMeeting?.status === 'completed' ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
                          <X className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      <span className={latestMeeting?.status === 'completed' ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-amber-900/90 dark:text-amber-300/90"}>
                        {latestMeeting?.status === 'completed'
                          ? "Reunión presencial realizada"
                          : latestMeeting
                            ? `Reunión coordinada (${meetingConfig.label}) - requiere marcarse como "Realizada"`
                            : "Agendar reunión presencial abajo y marcar como 'Realizada'"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 p-3 rounded-md">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500 dark:text-white/60 text-[12px]">Estado del legajo:</span>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${approvalConfig.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${approvalConfig.dot}`} />
                      {approvalConfig.label}
                    </span>
                  </div>
                  {driverProfile.rejectionReason && (
                    <p className="text-red-600 dark:text-red-400 text-[12px] mt-1.5 font-medium">Motivo: {driverProfile.rejectionReason}</p>
                  )}
                </div>

                {driverProfile.approvalStatus === 'approved' && (
                  <Button
                    variant="warningOutline"
                    fullWidth
                    isLoading={statusMutation.isPending}
                    onClick={() => statusMutation.mutate({ status: 'suspended' })}
                    className="mt-1"
                  >
                    Suspender legajo
                  </Button>
                )}

                {driverProfile.approvalStatus === 'suspended' && (
                  <Button
                    variant="primary"
                    fullWidth
                    isLoading={statusMutation.isPending}
                    onClick={() => statusMutation.mutate({ status: 'approved' })}
                    className="mt-1"
                  >
                    Reactivar y habilitar
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Panel de Reunión */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>{latestMeeting ? meetingConfig.cardTitle : 'Reunión presencial'}</CardTitle>
                {latestMeeting ? (
                  <Badge variant={meetingConfig.badgeVariant}>
                    {meetingConfig.label}
                  </Badge>
                ) : allDocsApproved ? (
                  <Badge variant="success" dot>
                    <Sparkles className="w-3 h-3 mr-0.5 inline" /> Habilitada
                  </Badge>
                ) : (
                  <Badge variant="default">
                    <Lock className="w-3 h-3 mr-0.5 inline" /> Bloqueada
                  </Badge>
                )}
              </div>
            </CardHeader>

            {latestMeeting ? (
              <div className="flex flex-col gap-4">
                {/* 1. ESTADO: REALIZADA */}
                {latestMeeting.status === 'completed' ? (
                  <div className="flex flex-col gap-3">
                    <div className="bg-emerald-50 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40 rounded-lg p-3.5 flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-[13px] font-semibold text-emerald-900 dark:text-emerald-200">
                          Reunión presencial completada
                        </h4>
                        <p className="text-[11.5px] text-emerald-700 dark:text-emerald-300/90 mt-0.5 leading-relaxed">
                          La entrevista presencial fue realizada satisfactoriamente y el requisito quedó cumplido.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 p-3 bg-gray-50/70 dark:bg-white/[0.02] border border-gray-100 dark:border-white/5 rounded-lg text-[12.5px]">
                      <div className="flex items-center gap-2 text-gray-700 dark:text-white/80">
                        <Calendar className="w-4 h-4 text-champagne-gold shrink-0" />
                        <span>Fecha realizada: <strong>{format(new Date(latestMeeting.scheduledAt), "dd/MM/yyyy • HH:mm'hs'", { locale: es })}</strong></span>
                      </div>
                      <div className="flex items-start gap-2 text-gray-700 dark:text-white/80">
                        <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                        <span>Lugar: <strong>{latestMeeting.location}</strong></span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* 2. ESTADOS ACTIVOS O PENDIENTES */
                  <div className="flex flex-col gap-4">
                    {/* Banners contextuales según estado */}
                    {latestMeeting.status === 'reschedule_requested' && (
                      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-lg p-3.5 flex items-start gap-3 animate-in fade-in">
                        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-[13px] font-semibold text-amber-900 dark:text-amber-200">
                            El conductor solicitó reprogramar
                          </h4>
                          <p className="text-[11.5px] text-amber-800 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                            No puede asistir en la fecha pautada. Elegí una nueva fecha y lugar a continuación para enviarle la nueva propuesta.
                          </p>
                        </div>
                      </div>
                    )}

                    {latestMeeting.status === 'confirmed' && (
                      <div className="bg-purple-50 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-800/40 rounded-lg p-3.5 flex items-start gap-3 animate-in fade-in">
                        <Check className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-[13px] font-semibold text-purple-900 dark:text-purple-200">
                            Cita confirmada por el conductor
                          </h4>
                          <p className="text-[11.5px] text-purple-800 dark:text-purple-300/90 mt-0.5 leading-relaxed">
                            El conductor aceptó la reunión en su aplicación móvil. Una vez que se concrete, registrá el resultado abajo.
                          </p>
                        </div>
                      </div>
                    )}

                    {latestMeeting.status === 'proposed' && (
                      <div className="bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 rounded-lg p-3.5 flex items-start gap-3 animate-in fade-in">
                        <Clock className="w-5 h-5 text-champagne-gold shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-[13px] font-semibold text-gray-900 dark:text-white">
                            Propuesta enviada al conductor
                          </h4>
                          <p className="text-[11.5px] text-gray-500 dark:text-white/60 mt-0.5 leading-relaxed">
                            Esperando confirmación o solicitud de reprogramación por parte del conductor desde su app.
                          </p>
                        </div>
                      </div>
                    )}

                    {latestMeeting.status === 'no_show' && (
                      <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 rounded-lg p-3.5 flex items-start gap-3 animate-in fade-in">
                        <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-[13px] font-semibold text-rose-900 dark:text-rose-200">
                            El conductor no asistió
                          </h4>
                          <p className="text-[11.5px] text-rose-800 dark:text-rose-300/90 mt-0.5 leading-relaxed">
                            El conductor no se presentó a la cita previa. Podés coordinar una nueva reunión presencial a continuación.
                          </p>
                        </div>
                      </div>
                    )}

                    {latestMeeting.status === 'cancelled' && (
                      <div className="bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg p-3.5 flex items-start gap-3 animate-in fade-in">
                        <X className="w-5 h-5 text-gray-500 dark:text-gray-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-[13px] font-semibold text-gray-800 dark:text-white">
                            Reunión cancelada
                          </h4>
                          <p className="text-[11.5px] text-gray-500 dark:text-white/60 mt-0.5 leading-relaxed">
                            La reunión anterior fue cancelada. Podés agendar una nueva fecha si la documentación continúa aprobada.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Fila de datos: Fecha y Lugar */}
                    <div className="grid grid-cols-1 gap-3 pb-3 border-b border-gray-100 dark:border-white/5">
                      <div>
                        <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Fecha y hora pautada</p>
                        <p className="text-gray-800 dark:text-white/90 text-[13px] font-medium flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-champagne-gold" />
                          {format(new Date(latestMeeting.scheduledAt), "dd/MM/yyyy • HH:mm'hs'", { locale: es })}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-0.5">Lugar</p>
                        <p className="text-gray-800 dark:text-white/90 text-[13px] leading-tight flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                          <span>{latestMeeting.location}</span>
                        </p>
                      </div>
                    </div>

                    {/* Botones de acción para cerrar la reunión (cuando está confirmada o propuesta) */}
                    {['proposed', 'confirmed'].includes(latestMeeting.status) && (
                      <div>
                        <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-2">
                          Cerrar resultado de la reunión
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          <Button
                            variant="success"
                            size="sm"
                            disabled={finalizeMeetingMutation.isPending}
                            onClick={() => finalizeMeetingMutation.mutate({ meetingId: latestMeeting.id, status: 'completed' })}
                            leftIcon={<Check className="w-3 h-3 stroke-[2.5]" />}
                          >
                            Realizada
                          </Button>
                          <Button
                            variant="warning"
                            size="sm"
                            disabled={finalizeMeetingMutation.isPending}
                            onClick={() => finalizeMeetingMutation.mutate({ meetingId: latestMeeting.id, status: 'no_show' })}
                            leftIcon={<AlertTriangle className="w-3 h-3" />}
                          >
                            No asistió
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={finalizeMeetingMutation.isPending}
                            onClick={() => finalizeMeetingMutation.mutate({ meetingId: latestMeeting.id, status: 'cancelled' })}
                            leftIcon={<X className="w-3 h-3 stroke-[2.5]" />}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Formulario de Reprogramación (si está propuesta o el conductor pidió reprogramar) */}
                    {['proposed', 'reschedule_requested'].includes(latestMeeting.status) && (
                      <div className="pt-4 border-t border-gray-100 dark:border-white/5 animate-in fade-in">
                        <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-2">
                          {latestMeeting.status === 'reschedule_requested' ? 'Coordinar nueva fecha solicitada' : 'Modificar fecha o reprogramar'}
                        </p>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <Input
                            label="Nueva Fecha"
                            type="date"
                            value={meetingDate}
                            onChange={(e) => setMeetingDate(e.target.value)}
                          />
                          <Input
                            label="Nueva Hora"
                            type="time"
                            value={meetingTime}
                            onChange={(e) => setMeetingTime(e.target.value)}
                          />
                        </div>
                        <Input
                          label="Nuevo Lugar"
                          type="text"
                          value={meetingLocation}
                          onChange={(e) => setMeetingLocation(e.target.value)}
                          rightIcon={<MapPin className="w-3.5 h-3.5" />}
                        />
                        <Button
                          className="mt-3"
                          variant="primary"
                          fullWidth
                          leftIcon={<Calendar className="w-3.5 h-3.5" />}
                          isLoading={rescheduleMutation.isPending}
                          onClick={handleRescheduleMeeting}
                        >
                          Confirmar nueva fecha
                        </Button>
                      </div>
                    )}

                    {/* Si fue no_show o cancelled: posibilidad de agendar una nueva reunión */}
                    {['no_show', 'cancelled'].includes(latestMeeting.status) && (
                      <div className="pt-4 border-t border-gray-100 dark:border-white/5 animate-in fade-in">
                        <p className="text-gray-400 dark:text-white/40 text-[10px] font-semibold uppercase tracking-wider mb-2">
                          Agendar nueva reunión presencial
                        </p>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <Input
                            label="Fecha"
                            type="date"
                            value={meetingDate}
                            onChange={(e) => setMeetingDate(e.target.value)}
                          />
                          <Input
                            label="Hora"
                            type="time"
                            value={meetingTime}
                            onChange={(e) => setMeetingTime(e.target.value)}
                          />
                        </div>
                        <Input
                          label="Lugar"
                          type="text"
                          value={meetingLocation}
                          onChange={(e) => setMeetingLocation(e.target.value)}
                          rightIcon={<MapPin className="w-3.5 h-3.5" />}
                        />
                        <Button
                          className="mt-3"
                          variant="primary"
                          fullWidth
                          leftIcon={<Calendar className="w-3.5 h-3.5" />}
                          isLoading={scheduleMutation.isPending}
                          onClick={handleScheduleMeeting}
                        >
                          Coordinar nueva reunión
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : !allDocsApproved ? (
              /* Estado Bloqueado cuando faltan documentos por aprobar */
              <div className="bg-gray-50/70 dark:bg-white/[0.02] border border-gray-100 dark:border-white/5 rounded-md p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-400 dark:text-white/40 shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-[13px] font-medium text-gray-800 dark:text-white">
                    Formulario bloqueado
                  </h4>
                  <p className="text-[11px] text-gray-500 dark:text-white/50 mt-1 leading-relaxed">
                    Debés aprobar primero los <strong>{pendingDocsCount} documento(s)</strong> pendientes para poder coordinar la fecha y lugar de la reunión.
                  </p>
                </div>
              </div>
            ) : (
              /* Formulario Activo y Desbloqueado */
              <div className="flex flex-col gap-4 animate-in fade-in">
                <div className="bg-[#E6F4EA] text-[#137333] border border-[#CEEAD6] dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/40 rounded-md p-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-[11px] font-medium">
                    Documentación completa. Coordiná la fecha y lugar:
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Fecha"
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                  />
                  <Input
                    label="Hora"
                    type="time"
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                  />
                </div>

                <Input
                  label="Lugar"
                  type="text"
                  value={meetingLocation}
                  onChange={(e) => setMeetingLocation(e.target.value)}
                  rightIcon={<MapPin className="w-3.5 h-3.5" />}
                />

                <Button
                  variant="primary"
                  fullWidth
                  leftIcon={<Calendar className="w-3.5 h-3.5" />}
                  isLoading={scheduleMutation.isPending}
                  onClick={handleScheduleMeeting}
                >
                  Agendar reunión presencial
                </Button>
              </div>
            )}
          </Card>

          {/* Billetera y cobro de deuda */}
          <DriverWalletCard
            driverId={driverProfile.id}
            driverName={personalData?.fullName || 'Conductor'}
          />

        </div>
      </div>

      <RejectionModal
        isOpen={!!rejectingDocId}
        onClose={() => setRejectingDocId(null)}
        title="Rechazar Documento"
        onSubmit={(reason) => {
          if (rejectingDocId) documentMutation.mutate({ docId: rejectingDocId, status: 'rejected', reason });
          setRejectingDocId(null);
        }}
      />

      <RejectionModal
        isOpen={rejectingApp}
        onClose={() => setRejectingApp(false)}
        title="Rechazar Postulación (Legajo Completo)"
        onSubmit={(reason) => {
          statusMutation.mutate({ status: 'rejected', reason });
          setRejectingApp(false);
        }}
      />

      <GracePeriodModal
        isOpen={!!gracePeriodDoc}
        onClose={() => setGracePeriodDoc(null)}
        documentTitle={gracePeriodDoc?.title || 'Documento'}
        currentGraceUntil={gracePeriodDoc?.graceUntil}
        isSubmitting={gracePeriodMutation.isPending}
        onSubmit={(days) => {
          if (!gracePeriodDoc) return;
          gracePeriodMutation.mutate(
            { docId: gracePeriodDoc.id, days },
            { onSuccess: () => setGracePeriodDoc(null) },
          );
        }}
      />
    </div>
  );
};

export default DriverDetailScreen;
