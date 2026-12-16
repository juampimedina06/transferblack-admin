import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDriverDetail } from './hooks/useDriverDetail';
import { DriverDetailSkeleton } from './components/DriverDetail/DriverDetailSkeleton';
import { DocumentCard, type DocumentRejectPayload } from './components/DriverDetail/DocumentCard';
import { RejectionModal } from './components/DriverDetail/RejectionModal';
import { GracePeriodModal } from './components/DriverDetail/GracePeriodModal';
import { DriverWalletCard } from './components/DriverDetail/DriverWalletCard';
import { DriverReviewsCard } from './components/DriverDetail/DriverReviewsCard';
import { GenderVerificationBlock } from './components/DriverDetail/GenderVerificationBlock';
import { DocumentImageModal } from './components/DriverDetail/DocumentImageModal';
import { DriverAvatar } from './components/DriverAvatar';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  AlertTriangle,
  Check,
  X,
  Lock,
  Clock,
  Sparkles,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import clsx from 'clsx';
import { format, differenceInYears, isAfter, isBefore } from 'date-fns';
import { es } from 'date-fns/locale';
import { extractApiErrorMessage } from '../../core/api/adminApi';
import { Button, Input } from '../components/common';
import type { DriverMeeting } from '../../core/drivers/interfaces/driver-detail.interface';
import {
  evaluateDocumentAi,
  resolveAiValidation,
} from '../../core/drivers/utils/aiValidation.utils';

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
    case 'suspended_debt':
      return {
        label: 'Pausado por deuda',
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
        dotClass: 'bg-emerald-500 dark:bg-emerald-400',
        textClass: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'confirmed':
      return {
        label: 'Confirmada',
        dotClass: 'bg-purple-500 dark:bg-purple-400',
        textClass: 'text-purple-700 dark:text-purple-400',
      };
    case 'reschedule_requested':
      return {
        label: 'Reprogramación solicitada',
        dotClass: 'bg-amber-500 dark:bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-400',
      };
    case 'no_show':
      return {
        label: 'No asistió',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      };
    case 'cancelled':
      return {
        label: 'Cancelada',
        dotClass: 'bg-gray-400 dark:bg-gray-400',
        textClass: 'text-gray-600 dark:text-gray-300',
      };
    case 'proposed':
    default:
      return {
        label: 'Propuesta enviada',
        dotClass: 'bg-amber-500 dark:bg-champagne-gold',
        textClass: 'text-amber-700 dark:text-champagne-gold',
      };
  }
};

type ReviewableDocument = {
  status: string;
  expiresAt?: string | null;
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
    batchApproveDocumentsMutation,
    gracePeriodMutation,
    statusMutation,
    scheduleMutation,
    finalizeMeetingMutation,
    rescheduleMutation,
  } = useDriverDetail(id!);

  const [rejectingDoc, setRejectingDoc] = useState<DocumentRejectPayload | null>(null);
  const [rejectingApp, setRejectingApp] = useState(false);
  const [isAvatarPreviewOpen, setIsAvatarPreviewOpen] = useState(false);
  const [showArchivedVehicles, setShowArchivedVehicles] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState<string | null>(null);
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

  const isArchivedVehicleStatus = (status: string) => status === 'replaced' || status === 'rejected';
  const vehicleStatusRank = (status: string) => {
    if (status === 'approved') return 0;
    if (status === 'pending') return 1;
    if (status === 'replaced') return 2;
    return 3;
  };

  const sortedVehicles = [...vehicles].sort(
    (a, b) => vehicleStatusRank(a.status) - vehicleStatusRank(b.status),
  );
  const currentVehicles = sortedVehicles.filter((v) => !isArchivedVehicleStatus(v.status));
  const archivedVehicles = sortedVehicles.filter((v) => isArchivedVehicleStatus(v.status));
  const displayVehicles = currentVehicles.length > 0 ? currentVehicles : sortedVehicles;

  const getDocsForVehicle = (vehicleId: string) =>
    vehicleDocuments.filter((doc) =>
      doc.vehicleId ? doc.vehicleId === vehicleId : displayVehicles.length === 1,
    );

  const activeVehicleIds = new Set(displayVehicles.map((v) => v.id));
  const activeVehicleDocuments = vehicleDocuments.filter((doc) =>
    doc.vehicleId ? activeVehicleIds.has(doc.vehicleId) : true,
  );

  const allDocuments = [...driverDocuments, ...activeVehicleDocuments];
  const allDocsApproved = allDocuments.length > 0 && allDocuments.every(isDocCleared);
  const pendingDocsCount = allDocuments.filter((d) => !isDocCleared(d)).length;
  const graceDocsCount = allDocuments.filter(hasActiveGrace).length;
  const clearedPersonalDocs = driverDocuments.filter(isDocCleared).length;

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

  const latestGraceUntil = allDocuments
    .filter(hasActiveGrace)
    .map((doc) => doc.graceUntil)
    .filter((d): d is string => Boolean(d))
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

  const primaryPlate = displayVehicles[0]?.plate ?? null;
  const aiSummary = allDocuments.reduce(
    (acc, doc) => {
      const isVehicleDoc = 'vehicleId' in doc && Boolean(doc.vehicleId);
      const matchingVehicle = isVehicleDoc
        ? vehicles.find((v) => v.id === doc.vehicleId)
        : undefined;
      const isDocExpired =
        doc.status === 'expired' ||
        (doc.expiresAt ? isBefore(new Date(doc.expiresAt), new Date()) : false);

      const evaluation = evaluateDocumentAi(resolveAiValidation(doc), {
        documentType: doc.documentType,
        declaredDocumentNumber: personalData.documentNumber,
        declaredPlate: matchingVehicle?.plate ?? primaryPlate,
        declaredIssuedAt: doc.issuedAt,
        declaredExpiresAt: doc.expiresAt,
        docStatus: doc.status,
        isExpired: isDocExpired,
      });

      if (evaluation.hasAnalysis) acc.analyzedCount += 1;
      if (evaluation.state === 'pre_validated') acc.preValidatedCount += 1;
      if (evaluation.state === 'needs_review') acc.alertsCount += 1;
      if (evaluation.canQuickApprove) acc.quickApprovableIds.push(doc.id);
      return acc;
    },
    {
      analyzedCount: 0,
      preValidatedCount: 0,
      alertsCount: 0,
      quickApprovableIds: [] as string[],
    },
  );

  const handleBatchApproveAi = () => {
    if (aiSummary.quickApprovableIds.length === 0) return;
    setBatchFeedback(null);
    batchApproveDocumentsMutation.mutate(aiSummary.quickApprovableIds, {
      onSuccess: ({ approvedCount, failedCount }) => {
        setBatchFeedback(
          failedCount > 0
            ? `Se aprobaron ${approvedCount} documento(s) pre-validados por IA. ${failedCount} requieren revisión manual.`
            : `Se aprobaron ${approvedCount} documento(s) pre-validados por IA correctamente.`,
        );
      },
      onError: (error) => {
        setBatchFeedback(
          extractApiErrorMessage(error, 'No se pudieron aprobar los documentos pre-validados.'),
        );
      },
    });
  };

  const profileMetaParts = [
    personalData.documentNumber ? `DNI ${personalData.documentNumber}` : null,
    personalData.birthDate
      ? `${format(new Date(personalData.birthDate), 'dd/MM/yyyy')} (${differenceInYears(new Date(), new Date(personalData.birthDate))} años)`
      : null,
    personalData.phoneE164 || null,
    personalData.addressText || null,
    personalData.email || null,
  ].filter(Boolean);

  return (
    <div className="w-full flex flex-col gap-5 px-4 py-5">
      {/* Back Link */}
      <button
        type="button"
        onClick={() => navigate('/conductores')}
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors w-max cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Volver a conductores
      </button>

      {/* Open Top Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <DriverAvatar
            fullName={personalData?.fullName}
            avatarUrl={personalData?.avatarUrl}
            size="md"
            onClick={personalData?.avatarUrl ? () => setIsAvatarPreviewOpen(true) : undefined}
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight truncate">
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
            </div>

            {profileMetaParts.length > 0 && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate tabular-nums">
                {profileMetaParts.join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Primary Header Actions */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {driverProfile.approvalStatus === 'approved' && (
            <Button
              variant="warningOutline"
              size="sm"
              className="!rounded-full !px-4 !py-2"
              isLoading={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ status: 'suspended' })}
            >
              Suspender legajo
            </Button>
          )}

          {driverProfile.approvalStatus === 'suspended' && (
            <Button
              variant="primary"
              size="sm"
              className="!rounded-full !px-4 !py-2"
              isLoading={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ status: 'approved' })}
            >
              Reactivar y habilitar
            </Button>
          )}

          {driverProfile.approvalStatus === 'pending' && (
            <>
              <Button
                variant="dangerOutline"
                size="sm"
                className="!rounded-full !px-4 !py-2"
                leftIcon={<X className="w-3.5 h-3.5 stroke-[2.5]" />}
                disabled={statusMutation.isPending}
                onClick={() => setRejectingApp(true)}
              >
                Rechazar
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="!rounded-full !px-4 !py-2"
                leftIcon={<Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                isLoading={statusMutation.isPending}
                onClick={handleApproveApplication}
              >
                Aprobar y habilitar
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Gold Hairline Divider */}
      <div className="h-px bg-gradient-to-r from-champagne-gold/55 via-champagne-gold/20 to-transparent" />

      {/* Only show top alerts when action is required */}
      {hasExpiredDocs && (
        <div className="bg-red-50/80 dark:bg-red-950/20 border border-red-200 dark:border-red-500/30 rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs text-red-800 dark:text-red-300">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <span>
            Hay documentos vencidos sin prórroga activa. Revisá los resaltados en rojo para otorgar plazo o rechazarlos.
          </span>
        </div>
      )}

      {statusMutation.isError && (
        <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <span>
            <strong>Rechazado por el servidor:</strong>{' '}
            {extractApiErrorMessage(
              statusMutation.error,
              'No se cumplen las condiciones para cambiar el estado del legajo.',
            )}
          </span>
        </div>
      )}

      {(aiSummary.analyzedCount > 0 || batchFeedback) && (
        <div className="tb-admin-card rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-gray-900 dark:text-white">
              <Sparkles className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
              {aiSummary.preValidatedCount}/{allDocuments.length} documentos pre-validados por IA
            </span>

            {aiSummary.alertsCount > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {aiSummary.alertsCount} con alertas IA
              </span>
            )}

            {batchFeedback && (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                · {batchFeedback}
              </span>
            )}
          </div>

          {aiSummary.quickApprovableIds.length > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              className="!rounded-full shrink-0"
              leftIcon={<Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              isLoading={batchApproveDocumentsMutation.isPending}
              onClick={handleBatchApproveAi}
            >
              Aprobar {aiSummary.quickApprovableIds.length} pre-validado
              {aiSummary.quickApprovableIds.length === 1 ? '' : 's'} por IA
            </Button>
          )}
        </div>
      )}

      {/* Main 2-Column Editorial Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* LEFT COLUMN - Open Sections */}
        <div className="xl:col-span-8 flex flex-col gap-7">
          {/* Documentación personal */}
          <section className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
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

              {!hasExpiredDocs && graceDocsCount > 0 && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  {graceDocsCount === 1
                    ? '1 documento con prórroga activa'
                    : `${graceDocsCount} documentos con prórroga activa`}
                  {latestGraceUntil
                    ? ` hasta el ${format(new Date(latestGraceUntil), 'dd/MM/yyyy')}.`
                    : '.'}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5">
              {driverDocuments.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  {...doc}
                  variant="compact"
                  declaredDocumentNumber={personalData.documentNumber}
                  onApprove={handleApproveDocument}
                  onReject={setRejectingDoc}
                  onGrantGracePeriod={(docId, title, graceUntil) =>
                    setGracePeriodDoc({ id: docId, title, graceUntil })
                  }
                  isUpdating={
                    (documentMutation.isPending && documentMutation.variables?.docId === doc.id) ||
                    (batchApproveDocumentsMutation.isPending &&
                      aiSummary.quickApprovableIds.includes(doc.id)) ||
                    (gracePeriodMutation.isPending &&
                      gracePeriodMutation.variables?.docId === doc.id)
                  }
                />
              ))}
            </div>

            <GenderVerificationBlock
              driverId={id ?? driverProfile.id}
              gender={personalData?.gender}
              verifiedAt={driverProfile.genderVerifiedAt}
              verifiedBy={driverProfile.genderVerifiedBy}
            />
          </section>

          {/* Vehículo declarado (solo unidades vigentes / activas, filtrando documentos por vehicleId) */}
          {displayVehicles.map((vehicle) => {
            const docsForVehicle = getDocsForVehicle(vehicle.id);
            const clearedForVehicle = docsForVehicle.filter(isDocCleared).length;
            const isPendingChange =
              vehicle.status === 'pending' && driverProfile.approvalStatus === 'approved';

            return (
              <section key={vehicle.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                      {isPendingChange ? 'Cambio de vehículo pendiente' : 'Vehículo declarado'}
                    </h2>
                    {isPendingChange && (
                      <Link
                        to="/conductores/cambios-vehiculo"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-champagne-gold hover:underline"
                      >
                        Auditar cambio
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                  <span
                    className={clsx(
                      'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap select-none',
                      clearedForVehicle === docsForVehicle.length && docsForVehicle.length > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400',
                    )}
                  >
                    <span
                      className={clsx(
                        'w-1.5 h-1.5 rounded-full',
                        clearedForVehicle === docsForVehicle.length && docsForVehicle.length > 0
                          ? 'bg-emerald-500 dark:bg-emerald-400'
                          : 'bg-amber-500 dark:bg-amber-400',
                      )}
                    />
                    {clearedForVehicle} de {docsForVehicle.length} habilitados
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      Patente
                    </p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white uppercase mt-0.5">
                      {vehicle.plate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      Marca
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">
                      {vehicle.brand}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      Modelo
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">
                      {vehicle.model} {vehicle.year}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {docsForVehicle.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      {...doc}
                      variant="wide"
                      declaredPlate={vehicle.plate}
                      onApprove={handleApproveDocument}
                      onReject={setRejectingDoc}
                      onGrantGracePeriod={(docId, title, graceUntil) =>
                        setGracePeriodDoc({ id: docId, title, graceUntil })
                      }
                      isUpdating={
                        (documentMutation.isPending && documentMutation.variables?.docId === doc.id) ||
                        (batchApproveDocumentsMutation.isPending &&
                          aiSummary.quickApprovableIds.includes(doc.id)) ||
                        (gracePeriodMutation.isPending &&
                          gracePeriodMutation.variables?.docId === doc.id)
                      }
                    />
                  ))}
                </div>
              </section>
            );
          })}

          {/* Historial colapsable de vehículos reemplazados o rechazados */}
          {archivedVehicles.length > 0 && currentVehicles.length > 0 && (
            <section className="tb-admin-card rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowArchivedVehicles((prev) => !prev)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-gray-50/70 dark:hover:bg-white/[0.03] transition-colors"
              >
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    Historial de vehículos anteriores ({archivedVehicles.length})
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Unidades reemplazadas o solicitudes rechazadas previamente.
                  </p>
                </div>
                <ChevronDown
                  className={clsx(
                    'w-4 h-4 text-gray-400 transition-transform duration-200',
                    showArchivedVehicles && 'rotate-180',
                  )}
                />
              </button>

              {showArchivedVehicles && (
                <div className="px-5 pb-5 pt-2 border-t border-gray-100 dark:border-white/[0.06] space-y-6">
                  {archivedVehicles.map((vehicle) => {
                    const docsForVehicle = getDocsForVehicle(vehicle.id);
                    const statusLabel = vehicle.status === 'replaced' ? 'Reemplazado' : 'Rechazado';
                    return (
                      <div key={vehicle.id} className="space-y-3 opacity-85">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="font-mono font-bold uppercase text-gray-900 dark:text-white">
                              {vehicle.plate}
                            </span>
                            <span className="text-gray-600 dark:text-gray-300">
                              {vehicle.brand} {vehicle.model} {vehicle.year}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                            <span
                              className={clsx(
                                'w-1.5 h-1.5 rounded-full',
                                vehicle.status === 'replaced' ? 'bg-gray-400' : 'bg-red-500',
                              )}
                            />
                            {statusLabel}
                          </span>
                        </div>
                        {docsForVehicle.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {docsForVehicle.map((doc) => (
                              <DocumentCard
                                key={doc.id}
                                {...doc}
                                variant="wide"
                                declaredPlate={vehicle.plate}
                                onApprove={handleApproveDocument}
                                onReject={setRejectingDoc}
                                onGrantGracePeriod={(docId, title, graceUntil) =>
                                  setGracePeriodDoc({ id: docId, title, graceUntil })
                                }
                                isUpdating={
                                  (documentMutation.isPending &&
                                    documentMutation.variables?.docId === doc.id) ||
                                  (gracePeriodMutation.isPending &&
                                    gracePeriodMutation.variables?.docId === doc.id)
                                }
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Reseñas del conductor */}
          <DriverReviewsCard key={driverProfile.id} driverId={driverProfile.id} />
        </div>

        {/* RIGHT COLUMN - Unified Executive Sidebar Card */}
        <aside className="xl:col-span-4 tb-admin-card rounded-2xl divide-y divide-gray-100 dark:divide-white/[0.06] overflow-hidden">
          {/* Block 1: Estado del legajo */}
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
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
              <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                Motivo: {driverProfile.rejectionReason}
              </p>
            )}

            {driverProfile.approvalStatus === 'pending' && (
              <div className="bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 rounded-xl p-3 space-y-1.5 text-xs">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Requisitos para habilitar
                </p>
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
                      ? 'Documentación habilitada'
                      : `Faltan ${pendingDocsCount} documento(s)`}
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
                      : 'Reunión presencial pendiente'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Block 2: Reunión presencial */}
          <div className="p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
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
                <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap select-none">
                  <Lock className="w-3 h-3" />
                  Bloqueada
                </span>
              )}
            </div>

            {latestMeeting ? (
              latestMeeting.status === 'completed' ? (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">
                    {format(new Date(latestMeeting.scheduledAt), "dd/MM/yyyy · HH:mm 'hs'", {
                      locale: es,
                    })}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug">
                    {latestMeeting.location}
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">
                      {format(new Date(latestMeeting.scheduledAt), "dd/MM/yyyy · HH:mm 'hs'", {
                        locale: es,
                      })}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                      {latestMeeting.location}
                    </p>
                  </div>

                  {latestMeeting.status === 'reschedule_requested' && (
                    <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 rounded-xl p-2.5">
                      El conductor solicitó reprogramar. Elegí una nueva fecha abajo.
                    </p>
                  )}

                  {latestMeeting.status === 'proposed' && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
                      Esperando confirmación desde su app.
                    </p>
                  )}

                  {['proposed', 'confirmed'].includes(latestMeeting.status) && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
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
                      >
                        Cancelar
                      </Button>
                    </div>
                  )}

                  {['proposed', 'reschedule_requested'].includes(latestMeeting.status) && (
                    <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06] space-y-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                        Reprogramar fecha
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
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
                        className="!rounded-full"
                        variant="primary"
                        size="sm"
                        fullWidth
                        leftIcon={<Calendar className="w-3.5 h-3.5" />}
                        isLoading={rescheduleMutation.isPending}
                        onClick={handleRescheduleMeeting}
                      >
                        Confirmar nueva fecha
                      </Button>
                    </div>
                  )}

                  {['no_show', 'cancelled'].includes(latestMeeting.status) && (
                    <div className="pt-3 border-t border-gray-100 dark:border-white/[0.06] space-y-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                        Agendar nueva reunión
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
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
                        className="!rounded-full"
                        variant="primary"
                        size="sm"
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
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                Aprobá primero los <strong>{pendingDocsCount} documento(s)</strong> pendientes para habilitar el agendamiento.
              </p>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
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
                  size="sm"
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
          </div>

          {/* Block 3: Billetera y saldo */}
          <DriverWalletCard
            driverId={driverProfile.id}
            driverName={personalData?.fullName || 'Conductor'}
            embedded
          />
        </aside>
      </div>

      <RejectionModal
        isOpen={!!rejectingDoc}
        onClose={() => setRejectingDoc(null)}
        title={rejectingDoc ? `Rechazar: ${rejectingDoc.title}` : 'Rechazar documento'}
        suggestedReason={rejectingDoc?.suggestedReason}
        aiAlerts={rejectingDoc?.aiAlerts}
        onSubmit={(reason) => {
          if (rejectingDoc)
            documentMutation.mutate({ docId: rejectingDoc.id, status: 'rejected', reason });
          setRejectingDoc(null);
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

      {personalData?.avatarUrl && (
        <DocumentImageModal
          isOpen={isAvatarPreviewOpen}
          imageUrl={personalData.avatarUrl}
          title={`Foto de perfil · ${personalData.fullName || 'Conductor'}`}
          onClose={() => setIsAvatarPreviewOpen(false)}
        />
      )}
    </div>
  );
};

export default DriverDetailScreen;
