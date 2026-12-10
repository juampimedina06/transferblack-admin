import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDriverDetail } from './hooks/useDriverDetail';
import { DriverDetailSkeleton } from './components/DriverDetail/DriverDetailSkeleton';
import { DocumentCard } from './components/DriverDetail/DocumentCard';
import { RejectionModal } from './components/DriverDetail/RejectionModal';
import { GracePeriodModal } from './components/DriverDetail/GracePeriodModal';
import { DriverWalletCard } from './components/DriverDetail/DriverWalletCard';
import { DriverReviewsCard } from './components/DriverDetail/DriverReviewsCard';
import {
  ArrowLeft,
  Calendar,
  CalendarClock,
  MapPin,
  AlertTriangle,
  Check,
  X,
  Lock,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import clsx from 'clsx';
import { format, differenceInYears, isAfter, isBefore } from 'date-fns';
import { es } from 'date-fns/locale';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import { Button, Input } from '../components/common';
import type { DriverMeeting } from '../../core/drivers/interfaces/driver-detail.interface';

const getApprovalStatusConfig = (status: string) => {
  switch (status) {
    case 'approved':
      return {
        label: 'Aprobado y habilitado',
        dotClass: 'bg-emerald-500 dark:bg-emerald-400',
        textClass: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'rejected':
      return {
        label: 'Rechazado',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      };
    case 'suspended_documents':
      return {
        label: 'Suspendido por documentación',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      };
    case 'suspended':
      return {
        label: 'Suspendido',
        dotClass: 'bg-gray-400 dark:bg-gray-400',
        textClass: 'text-gray-600 dark:text-gray-300',
      };
    case 'pending':
    default:
      return {
        label: 'Pendiente de aprobación',
        dotClass: 'bg-amber-500 dark:bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-400',
      };
  }
};

const getMeetingStatusConfig = (status?: DriverMeeting['status']) => {
  switch (status) {
    case 'completed':
      return {
        label: 'Realizada',
        shortLabel: 'realizada',
        dotClass: 'bg-emerald-500 dark:bg-emerald-400',
        textClass: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'confirmed':
      return {
        label: 'Confirmada',
        shortLabel: 'confirmada',
        dotClass: 'bg-purple-500 dark:bg-purple-400',
        textClass: 'text-purple-700 dark:text-purple-400',
      };
    case 'reschedule_requested':
      return {
        label: 'Reprogramación solicitada',
        shortLabel: 'reprogramación',
        dotClass: 'bg-amber-500 dark:bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-400',
      };
    case 'no_show':
      return {
        label: 'No asistió',
        shortLabel: 'no asistió',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      };
    case 'cancelled':
      return {
        label: 'Cancelada',
        shortLabel: 'cancelada',
        dotClass: 'bg-gray-400 dark:bg-gray-400',
        textClass: 'text-gray-600 dark:text-gray-300',
      };
    case 'proposed':
    default:
      return {
        label: 'Propuesta enviada',
        shortLabel: 'propuesta',
        dotClass: 'bg-amber-500 dark:bg-champagne-gold',
        textClass: 'text-amber-700 dark:text-champagne-gold',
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
  const {
    detailQuery,
    documentMutation,
    gracePeriodMutation,
    statusMutation,
    scheduleMutation,
    finalizeMeetingMutation,
    rescheduleMutation,
  } = useDriverDetail(id!);

  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectingApp, setRejectingApp] = useState(false);
  const [gracePeriodDoc, setGracePeriodDoc] = useState<{
    id: string;
    title: string;
    graceUntil?: string | null;
  } | null>(null);

  const [meetingDate, setMeetingDate] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [meetingLocation, setMeetingLocation] = useState(
    'Oficina Transfer Black · Av. Colón 856, piso 4',
  );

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
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Error al cargar el expediente
        </h2>
        <button
          type="button"
          onClick={() => navigate('/conductores')}
          className="mt-4 text-champagne-gold hover:underline cursor-pointer"
        >
          Volver a la lista
        </button>
      </div>
    );
  }

  const {
    driverProfile,
    personalData,
    vehicles,
    driverDocuments = [],
    vehicleDocuments = [],
    latestMeeting,
  } = detailQuery.data;

  const approvalConfig = getApprovalStatusConfig(driverProfile.approvalStatus);
  const meetingConfig = getMeetingStatusConfig(latestMeeting?.status);

  const allDocuments = [...driverDocuments, ...vehicleDocuments];
  const allDocsApproved = allDocuments.length > 0 && allDocuments.every(isDocCleared);
  const pendingDocsCount = allDocuments.filter((d) => !isDocCleared(d)).length;
  const graceDocsCount = allDocuments.filter(hasActiveGrace).length;
  const clearedPersonalDocs = driverDocuments.filter(isDocCleared).length;
  const clearedVehicleDocs = vehicleDocuments.filter(isDocCleared).length;

  const handleApproveDocument = (docId: string) => {
    documentMutation.mutate({ docId, status: 'approved' });
  };

  const handleApproveApplication = () => {
    statusMutation.mutate({ status: 'approved' });
  };

  const handleScheduleMeeting = () => {
    if (!allDocsApproved) {
      alert(
        `Debés aprobar primero toda la documentación (${pendingDocsCount} pendiente${pendingDocsCount > 1 ? 's' : ''}) para poder agendar una reunión presencial.`,
      );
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
    rescheduleMutation.mutate({
      meetingId: latestMeeting!.id,
      scheduledAt,
      location: meetingLocation,
    });
  };

  const hasExpiredDocs = allDocuments.some(
    (doc) => doc.expiresAt && isBefore(new Date(doc.expiresAt), new Date()) && !hasActiveGrace(doc),
  );

  const initials = personalData?.fullName
    ? personalData.fullName.trim().substring(0, 2).toUpperCase()
    : 'CO';

  return (
    <div className="w-full flex flex-col gap-5 px-4 py-5">
      {/* Back link */}
      <button
        type="button"
        onClick={() => navigate('/conductores')}
        className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors w-max cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver a conductores
      </button>

      {/* Top Status Banner */}
      {allDocsApproved && !hasExpiredDocs && (
        <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-500/25 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-950 dark:text-white">
                Documentación 100% aprobada
              </h2>
              <p className="text-xs text-emerald-800/85 dark:text-gray-400 mt-0.5">
                Todos los documentos personales y del vehículo están validados. El formulario de reunión presencial fue desbloqueado.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap select-none self-start sm:self-center">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            Habilitado para reunión
          </span>
        </div>
      )}

      {hasExpiredDocs && (
        <div className="bg-red-50/80 dark:bg-red-950/20 border border-red-200 dark:border-red-500/30 rounded-2xl px-5 py-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-xs sm:text-[13px] font-medium text-red-800 dark:text-red-300">
            Atención: Hay documentos vencidos sin prórroga activa. Revisá las tarjetas resaltadas en rojo para otorgar plazo o rechazarlos.
          </p>
        </div>
      )}

      {!hasExpiredDocs && graceDocsCount > 0 && (
        <div className="bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/90 dark:border-amber-500/30 rounded-2xl px-5 py-4 flex items-center gap-3">
          <CalendarClock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-xs sm:text-[13px] font-medium text-amber-900 dark:text-amber-200">
            {graceDocsCount === 1
              ? '1 documento opera con plazo de gracia activo.'
              : `${graceDocsCount} documentos operan con plazo de gracia activo.`}{' '}
            El flujo de reunión presencial y aprobación permanece habilitado mientras renueva la documentación.
          </p>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          {/* Profile Summary Card */}
          <section className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start gap-5 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-dark-card border border-gray-200/80 dark:border-white/[0.08] flex items-center justify-center text-gray-800 dark:text-champagne-gold text-xl font-bold uppercase shrink-0">
              {initials}
            </div>

            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {personalData?.fullName || 'Conductor'}
                </h1>

                <span
                  className={clsx(
                    'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                    approvalConfig.textClass,
                  )}
                >
                  <span className={clsx('w-1.5 h-1.5 rounded-full', approvalConfig.dotClass)} />
                  {approvalConfig.label}
                </span>

                {latestMeeting && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 whitespace-nowrap select-none">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 dark:bg-purple-400" />
                    Reunión {format(new Date(latestMeeting.scheduledAt), 'dd/MM · HH:mm')}{' '}
                    {meetingConfig.shortLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 mt-4 pt-1">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    DNI
                  </p>
                  <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5 tabular-nums">
                    {personalData.documentNumber || '—'}
                  </p>
                </div>

                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Fecha de nacimiento
                  </p>
                  <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5 tabular-nums">
                    {personalData.birthDate
                      ? `${format(new Date(personalData.birthDate), 'dd/MM/yyyy')} · ${differenceInYears(new Date(), new Date(personalData.birthDate))} años`
                      : '—'}
                  </p>
                </div>

                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Teléfono
                  </p>
                  <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5 tabular-nums">
                    {personalData.phoneE164 || '—'}
                  </p>
                </div>

                {personalData.addressText && (
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      Domicilio
                    </p>
                    <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5 leading-snug">
                      {personalData.addressText}
                    </p>
                  </div>
                )}

                {personalData.email && (
                  <div className="col-span-2 md:col-span-1">
                    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      Correo
                    </p>
                    <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5 truncate">
                      {personalData.email}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Documentación Personal */}
          <section className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                Documentación personal
              </h2>
              <span
                className={clsx(
                  'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                  clearedPersonalDocs === driverDocuments.length && driverDocuments.length > 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400',
                )}
              >
                <span
                  className={clsx(
                    'w-1.5 h-1.5 rounded-full',
                    clearedPersonalDocs === driverDocuments.length && driverDocuments.length > 0
                      ? 'bg-emerald-500 dark:bg-emerald-400'
                      : 'bg-amber-500 dark:bg-amber-400',
                  )}
                />
                {clearedPersonalDocs} de {driverDocuments.length} habilitados
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {driverDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  {...doc}
                  onApprove={handleApproveDocument}
                  onReject={setRejectingDocId}
                  onGrantGracePeriod={(docId, title, graceUntil) =>
                    setGracePeriodDoc({ id: docId, title, graceUntil })
                  }
                  isUpdating={
                    (documentMutation.isPending && documentMutation.variables?.docId === doc.id) ||
                    (gracePeriodMutation.isPending &&
                      gracePeriodMutation.variables?.docId === doc.id)
                  }
                />
              ))}
            </div>
          </section>

          {/* Vehículo Declarado */}
          {vehicles.map((vehicle) => (
            <section
              key={vehicle.id}
              className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-5 sm:p-6 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  Vehículo declarado
                </h2>
                <span
                  className={clsx(
                    'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                    clearedVehicleDocs === vehicleDocuments.length && vehicleDocuments.length > 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400',
                  )}
                >
                  <span
                    className={clsx(
                      'w-1.5 h-1.5 rounded-full',
                      clearedVehicleDocs === vehicleDocuments.length && vehicleDocuments.length > 0
                        ? 'bg-emerald-500 dark:bg-emerald-400'
                        : 'bg-amber-500 dark:bg-amber-400',
                    )}
                  />
                  {clearedVehicleDocs} de {vehicleDocuments.length} habilitados
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-5 pb-4 border-b border-gray-100 dark:border-white/[0.06]">
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Patente
                  </p>
                  <p className="text-[13.5px] font-semibold text-gray-900 dark:text-white mt-0.5 uppercase">
                    {vehicle.plate}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Marca
                  </p>
                  <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                    {vehicle.brand}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Modelo
                  </p>
                  <p className="text-[13.5px] font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                    {vehicle.model} {vehicle.year}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vehicleDocuments.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    {...doc}
                    onApprove={handleApproveDocument}
                    onReject={setRejectingDocId}
                    onGrantGracePeriod={(docId, title, graceUntil) =>
                      setGracePeriodDoc({ id: docId, title, graceUntil })
                    }
                    isUpdating={
                      (documentMutation.isPending && documentMutation.variables?.docId === doc.id) ||
                      (gracePeriodMutation.isPending &&
                        gracePeriodMutation.variables?.docId === doc.id)
                    }
                  />
                ))}
              </div>
            </section>
          ))}

          {/* Reseñas del Conductor */}
          <DriverReviewsCard key={driverProfile.id} driverId={driverProfile.id} />
        </div>

        {/* RIGHT COLUMN - Sidebar */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* Panel de Decisión / Estado del Legajo */}
          <div className="flex flex-col gap-3">
            {driverProfile.approvalStatus === 'pending' ? (
              <section className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-5 shadow-sm flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-white/[0.06]">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                    Estado del legajo
                  </span>
                  <span
                    className={clsx(
                      'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                      approvalConfig.textClass,
                    )}
                  >
                    <span className={clsx('w-1.5 h-1.5 rounded-full', approvalConfig.dotClass)} />
                    {approvalConfig.label}
                  </span>
                </div>

                {statusMutation.isError && (
                  <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Rechazado por el servidor:</p>
                      <p className="text-[11px] mt-0.5 opacity-90">
                        {extractApiErrorMessage(
                          statusMutation.error,
                          'No se cumplen las condiciones para aprobar.',
                        )}
                      </p>
                    </div>
                  </div>
                )}

                <Button
                  variant="primary"
                  fullWidth
                  className="!rounded-full"
                  leftIcon={<Check className="w-4 h-4 stroke-[2.5]" />}
                  isLoading={statusMutation.isPending}
                  onClick={handleApproveApplication}
                >
                  Aprobar y habilitar
                </Button>

                <Button
                  variant="dangerOutline"
                  fullWidth
                  className="!rounded-full"
                  leftIcon={<X className="w-4 h-4 stroke-[2.5]" />}
                  disabled={statusMutation.isPending}
                  onClick={() => setRejectingApp(true)}
                >
                  Rechazar postulación
                </Button>

                {/* Requisitos para habilitar */}
                <div className="mt-1 bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 rounded-xl p-3.5 flex flex-col gap-2">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Requisitos para habilitar
                  </p>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      {allDocsApproved ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[2.5]" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 stroke-[2.5]" />
                      )}
                      <span
                        className={
                          allDocsApproved
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-amber-900 dark:text-amber-200'
                        }
                      >
                        {allDocsApproved
                          ? graceDocsCount > 0
                            ? `Documentación habilitada (${graceDocsCount} con prórroga)`
                            : 'Todos los documentos aprobados'
                          : `Faltan habilitar ${pendingDocsCount} documento(s)`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {latestMeeting?.status === 'completed' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[2.5]" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 stroke-[2.5]" />
                      )}
                      <span
                        className={
                          latestMeeting?.status === 'completed'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-amber-900 dark:text-amber-200'
                        }
                      >
                        {latestMeeting?.status === 'completed'
                          ? 'Reunión presencial realizada'
                          : latestMeeting
                            ? `Reunión (${meetingConfig.label}) · falta marcar realizada`
                            : 'Agendar y marcar reunión como realizada'}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <>
                <section className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl px-5 py-4 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 leading-tight">
                      Estado del legajo
                    </span>
                    <span
                      className={clsx(
                        'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                        approvalConfig.textClass,
                      )}
                    >
                      <span className={clsx('w-1.5 h-1.5 rounded-full', approvalConfig.dotClass)} />
                      {approvalConfig.label}
                    </span>
                  </div>
                  {driverProfile.rejectionReason && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-2.5 pt-2.5 border-t border-gray-100 dark:border-white/[0.06] font-medium">
                      Motivo: {driverProfile.rejectionReason}
                    </p>
                  )}
                </section>

                {driverProfile.approvalStatus === 'approved' && (
                  <Button
                    variant="warningOutline"
                    fullWidth
                    className="!rounded-full !py-2.5"
                    isLoading={statusMutation.isPending}
                    onClick={() => statusMutation.mutate({ status: 'suspended' })}
                  >
                    Suspender legajo
                  </Button>
                )}

                {driverProfile.approvalStatus === 'suspended' && (
                  <Button
                    variant="primary"
                    fullWidth
                    className="!rounded-full !py-2.5"
                    isLoading={statusMutation.isPending}
                    onClick={() => statusMutation.mutate({ status: 'approved' })}
                  >
                    Reactivar y habilitar
                  </Button>
                )}
              </>
            )}
          </div>

          {/* Panel de Reunión Presencial */}
          <section className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                Reunión presencial
              </h2>

              {latestMeeting ? (
                <span
                  className={clsx(
                    'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                    meetingConfig.textClass,
                  )}
                >
                  <span className={clsx('w-1.5 h-1.5 rounded-full', meetingConfig.dotClass)} />
                  {meetingConfig.label}
                </span>
              ) : allDocsApproved ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  Habilitada
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap select-none">
                  <Lock className="w-3 h-3" />
                  Bloqueada
                </span>
              )}
            </div>

            {latestMeeting ? (
              latestMeeting.status === 'completed' ? (
                <div className="flex flex-col gap-3.5">
                  <div className="bg-gray-50/90 dark:bg-dark-card border border-gray-200/70 dark:border-white/[0.06] rounded-xl p-3.5">
                    <h4 className="text-[13px] font-semibold text-gray-900 dark:text-white">
                      Reunión presencial completada
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                      La entrevista se realizó satisfactoriamente y el requisito quedó cumplido.
                    </p>
                  </div>

                  <div className="space-y-2.5 text-xs pt-0.5">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-gray-500 dark:text-gray-400 shrink-0">Fecha</span>
                      <span className="font-semibold text-gray-900 dark:text-white text-right tabular-nums">
                        {format(new Date(latestMeeting.scheduledAt), "dd/MM/yyyy · HH:mm 'hs'", {
                          locale: es,
                        })}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4 pt-2.5 border-t border-gray-100 dark:border-white/[0.06]">
                      <span className="text-gray-500 dark:text-gray-400 shrink-0">Lugar</span>
                      <span className="font-medium text-gray-900 dark:text-white text-right leading-snug">
                        {latestMeeting.location}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Contextual state summary */}
                  {latestMeeting.status === 'reschedule_requested' && (
                    <div className="bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/40 rounded-xl p-3.5 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                          El conductor solicitó reprogramar
                        </h4>
                        <p className="text-[11.5px] text-amber-800/90 dark:text-amber-300/85 mt-0.5 leading-relaxed">
                          Elegí una nueva fecha y lugar abajo para enviarle la propuesta actualizada.
                        </p>
                      </div>
                    </div>
                  )}

                  {latestMeeting.status === 'confirmed' && (
                    <div className="bg-purple-50 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-800/40 rounded-xl p-3.5 flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-semibold text-purple-900 dark:text-purple-200">
                          Cita confirmada por el conductor
                        </h4>
                        <p className="text-[11.5px] text-purple-800/90 dark:text-purple-300/85 mt-0.5 leading-relaxed">
                          Aceptó la reunión desde su app. Cuando se concrete, registrá el resultado abajo.
                        </p>
                      </div>
                    </div>
                  )}

                  {latestMeeting.status === 'proposed' && (
                    <div className="bg-gray-50 dark:bg-dark-card border border-gray-200/80 dark:border-white/[0.06] rounded-xl p-3.5 flex items-start gap-2.5">
                      <Clock className="w-4 h-4 text-champagne-gold shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-semibold text-gray-900 dark:text-white">
                          Propuesta enviada al conductor
                        </h4>
                        <p className="text-[11.5px] text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                          Esperando confirmación o solicitud de reprogramación desde su app.
                        </p>
                      </div>
                    </div>
                  )}

                  {latestMeeting.status === 'no_show' && (
                    <div className="bg-red-50 dark:bg-red-950/25 border border-red-200 dark:border-red-800/40 rounded-xl p-3.5 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-semibold text-red-900 dark:text-red-200">
                          El conductor no asistió
                        </h4>
                        <p className="text-[11.5px] text-red-800/90 dark:text-red-300/85 mt-0.5 leading-relaxed">
                          Podés coordinar una nueva reunión presencial a continuación.
                        </p>
                      </div>
                    </div>
                  )}

                  {latestMeeting.status === 'cancelled' && (
                    <div className="bg-gray-50 dark:bg-dark-card border border-gray-200/80 dark:border-white/[0.06] rounded-xl p-3.5 flex items-start gap-2.5">
                      <X className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-semibold text-gray-900 dark:text-white">
                          Reunión cancelada
                        </h4>
                        <p className="text-[11.5px] text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                          Podés agendar una nueva fecha si la documentación continúa aprobada.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Scheduled date & location */}
                  <div className="space-y-2 text-xs pb-3 border-b border-gray-100 dark:border-white/[0.06]">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-gray-500 dark:text-gray-400 shrink-0">Fecha</span>
                      <span className="font-semibold text-gray-900 dark:text-white text-right tabular-nums">
                        {format(new Date(latestMeeting.scheduledAt), "dd/MM/yyyy · HH:mm 'hs'", {
                          locale: es,
                        })}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-gray-500 dark:text-gray-400 shrink-0">Lugar</span>
                      <span className="font-medium text-gray-900 dark:text-white text-right leading-snug">
                        {latestMeeting.location}
                      </span>
                    </div>
                  </div>

                  {/* Close meeting actions */}
                  {['proposed', 'confirmed'].includes(latestMeeting.status) && (
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
                        Cerrar resultado
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <Button
                          variant="success"
                          size="sm"
                          disabled={finalizeMeetingMutation.isPending}
                          onClick={() =>
                            finalizeMeetingMutation.mutate({
                              meetingId: latestMeeting.id,
                              status: 'completed',
                            })
                          }
                          leftIcon={<Check className="w-3 h-3 stroke-[2.5]" />}
                        >
                          Realizada
                        </Button>
                        <Button
                          variant="warning"
                          size="sm"
                          disabled={finalizeMeetingMutation.isPending}
                          onClick={() =>
                            finalizeMeetingMutation.mutate({
                              meetingId: latestMeeting.id,
                              status: 'no_show',
                            })
                          }
                          leftIcon={<AlertTriangle className="w-3 h-3" />}
                        >
                          No asistió
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={finalizeMeetingMutation.isPending}
                          onClick={() =>
                            finalizeMeetingMutation.mutate({
                              meetingId: latestMeeting.id,
                              status: 'cancelled',
                            })
                          }
                          leftIcon={<X className="w-3 h-3 stroke-[2.5]" />}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Reschedule form */}
                  {['proposed', 'reschedule_requested'].includes(latestMeeting.status) && (
                    <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06]">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2.5">
                        {latestMeeting.status === 'reschedule_requested'
                          ? 'Coordinar nueva fecha solicitada'
                          : 'Modificar fecha o reprogramar'}
                      </p>
                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <Input
                          label="Nueva fecha"
                          type="date"
                          value={meetingDate}
                          onChange={(e) => setMeetingDate(e.target.value)}
                        />
                        <Input
                          label="Nueva hora"
                          type="time"
                          value={meetingTime}
                          onChange={(e) => setMeetingTime(e.target.value)}
                        />
                      </div>
                      <Input
                        label="Nuevo lugar"
                        type="text"
                        value={meetingLocation}
                        onChange={(e) => setMeetingLocation(e.target.value)}
                        rightIcon={<MapPin className="w-3.5 h-3.5" />}
                      />
                      <Button
                        className="mt-3 !rounded-full"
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

                  {/* Schedule new meeting after no_show / cancelled */}
                  {['no_show', 'cancelled'].includes(latestMeeting.status) && (
                    <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06]">
                      <p className="text-[10.5px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2.5">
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
                        className="mt-3 !rounded-full"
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
              )
            ) : !allDocsApproved ? (
              <div className="bg-gray-50/80 dark:bg-dark-card border border-gray-200/70 dark:border-white/[0.06] rounded-xl p-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-400 shrink-0 mt-0.5">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-gray-900 dark:text-white">
                    Formulario bloqueado
                  </h4>
                  <p className="text-[11.5px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                    Aprobá primero los <strong>{pendingDocsCount} documento(s)</strong> pendientes para coordinar fecha y lugar.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                <div className="bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl p-3 flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-xs font-medium">
                    Documentación completa. Coordiná fecha y lugar:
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
                  className="!rounded-full"
                  leftIcon={<Calendar className="w-3.5 h-3.5" />}
                  isLoading={scheduleMutation.isPending}
                  onClick={handleScheduleMeeting}
                >
                  Agendar reunión presencial
                </Button>
              </div>
            )}
          </section>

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
        title="Rechazar documento"
        onSubmit={(reason) => {
          if (rejectingDocId)
            documentMutation.mutate({ docId: rejectingDocId, status: 'rejected', reason });
          setRejectingDocId(null);
        }}
      />

      <RejectionModal
        isOpen={rejectingApp}
        onClose={() => setRejectingApp(false)}
        title="Rechazar postulación (legajo completo)"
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
