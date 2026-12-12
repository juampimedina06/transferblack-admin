import React, { useEffect, useMemo, useRef, useState } from 'react';
import { format, isAfter, isBefore } from 'date-fns';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Eye,
  FileText,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { getImageCacheKey, getImageUrl } from '../../../../core/drivers/utils/getImageUrl';
import type { DocumentAiValidation } from '../../../../core/drivers/interfaces/driver-detail.interface';
import {
  evaluateDocumentAi,
  resolveAiValidation,
} from '../../../../core/drivers/utils/aiValidation.utils';
import { DocumentImageModal } from './DocumentImageModal';

const DOCUMENT_META: Record<string, { label: string }> = {
  dni: { label: 'DNI (frente y dorso)' },
  license_d1: { label: 'Licencia (Clase D1)' },
  driver_license: { label: 'Licencia de conducir' },
  insurance_policy: { label: 'Póliza de seguro' },
  criminal_record_national: { label: 'Antecedentes penales (nacional)' },
  criminal_record_provincial: { label: 'Antecedentes penales (provincial)' },
  sex_offenses_registry: { label: 'Registro de ofensores sexuales' },
  vehicle_title: { label: 'Título de propiedad automotor' },
  itv: { label: 'Inspección técnica (ITV / RTO)' },
};

export interface DocumentRejectPayload {
  id: string;
  title: string;
  suggestedReason?: string;
  aiAlerts?: string[];
}

interface DocumentCardProps {
  id: string;
  type?: string;
  name?: string;
  documentType?: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  rejectionReason?: string;
  filePath: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  graceUntil?: string | null;
  aiValidation?: DocumentAiValidation | null;
  metadata?: { aiValidation?: DocumentAiValidation | null } | null;
  declaredDocumentNumber?: string | null;
  declaredPlate?: string | null;
  isUpdating?: boolean;
  variant?: 'compact' | 'wide';
  onApprove: (id: string) => void;
  onReject: (payload: DocumentRejectPayload) => void;
  onGrantGracePeriod: (id: string, title: string, graceUntil?: string | null) => void;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({
  id,
  type,
  name,
  documentType,
  status,
  rejectionReason,
  filePath,
  issuedAt,
  expiresAt,
  graceUntil,
  aiValidation,
  metadata,
  declaredDocumentNumber,
  declaredPlate,
  isUpdating = false,
  variant = 'compact',
  onApprove,
  onReject,
  onGrantGracePeriod,
}) => {
  const imageUrl = getImageUrl(filePath);
  const imageCacheKey = getImageCacheKey(imageUrl);
  const [stableImageUrl, setStableImageUrl] = useState(imageUrl);
  const lastCacheKeyRef = useRef(imageCacheKey);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Mantiene la URL ya cargada si solo rotó la firma presigned de S3 durante el polling.
  useEffect(() => {
    if (imageCacheKey !== lastCacheKeyRef.current || (!stableImageUrl && imageUrl)) {
      lastCacheKeyRef.current = imageCacheKey;
      setStableImageUrl(imageUrl);
    }
  }, [imageCacheKey, imageUrl, stableImageUrl]);

  const handleImageError = () => {
    if (imageUrl && imageUrl !== stableImageUrl) {
      setStableImageUrl(imageUrl);
    }
  };

  const rawType = (type || name || documentType || '').toLowerCase();
  const meta = DOCUMENT_META[rawType];
  const displayTitle =
    meta?.label ||
    rawType.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) ||
    'Documento';

  const isExpired =
    status === 'expired' || (expiresAt ? isBefore(new Date(expiresAt), new Date()) : false);
  const hasActiveGrace = Boolean(graceUntil && isAfter(new Date(graceUntil), new Date()));

  const resolvedAi = useMemo(
    () => resolveAiValidation({ aiValidation, metadata }),
    [aiValidation, metadata],
  );

  const aiEvaluation = useMemo(
    () =>
      evaluateDocumentAi(resolvedAi, {
        documentType: rawType,
        declaredDocumentNumber,
        declaredPlate,
        declaredIssuedAt: issuedAt,
        declaredExpiresAt: expiresAt,
        docStatus: status,
        isExpired,
      }),
    [resolvedAi, rawType, declaredDocumentNumber, declaredPlate, issuedAt, expiresAt, status, isExpired],
  );

  const statusIndicator = (() => {
    if (isExpired && hasActiveGrace) {
      return {
        label: 'En prórroga',
        dotClass: 'bg-amber-500 dark:bg-amber-400',
        textClass: 'text-amber-700 dark:text-amber-400',
      };
    }
    if (isExpired) {
      return {
        label: 'Vencido',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      };
    }
    if (status === 'approved') {
      return {
        label: 'Aprobado',
        dotClass: 'bg-emerald-500 dark:bg-emerald-400',
        textClass: 'text-emerald-700 dark:text-emerald-400',
      };
    }
    if (status === 'rejected') {
      return {
        label: 'Rechazado',
        dotClass: 'bg-red-500 dark:bg-red-400',
        textClass: 'text-red-700 dark:text-red-400',
      };
    }
    return {
      label: rejectionReason ? 'Re-subido' : 'Pendiente',
      dotClass: rejectionReason
        ? 'bg-purple-500 dark:bg-purple-400'
        : 'bg-amber-500 dark:bg-amber-400',
      textClass: rejectionReason
        ? 'text-purple-700 dark:text-purple-400'
        : 'text-amber-700 dark:text-amber-400',
    };
  })();

  const triggerReject = () =>
    onReject({
      id,
      title: displayTitle,
      suggestedReason: aiEvaluation.suggestedRejectionReason,
      aiAlerts: aiEvaluation.alerts,
    });

  return (
    <div className="group relative flex flex-col gap-2">
      {/* Loading Overlay */}
      {isUpdating && (
        <div className="absolute inset-0 bg-white/75 dark:bg-obsidian/80 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 rounded-xl transition-opacity">
          <Loader2 className="w-5 h-5 animate-spin text-champagne-gold" />
          <span className="text-[11px] font-medium text-gray-600 dark:text-white/70 mt-1">
            Actualizando...
          </span>
        </div>
      )}

      {/* Visual Thumbnail */}
      <div
        className={clsx(
          'w-full rounded-xl overflow-hidden relative group/thumb border transition-colors',
          variant === 'wide' ? 'h-28' : 'h-24',
          isExpired && !hasActiveGrace
            ? 'border-red-300 dark:border-red-500/40 bg-red-50/40 dark:bg-red-950/20'
            : aiEvaluation.state === 'needs_review' && status === 'pending'
              ? 'border-amber-300 dark:border-amber-500/45 bg-amber-50/30 dark:bg-amber-950/15'
              : isExpired && hasActiveGrace
                ? 'border-amber-300 dark:border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/20'
                : 'border-gray-200/80 dark:border-white/[0.08] bg-gray-100 dark:bg-dark-surface',
        )}
      >
        {stableImageUrl ? (
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="w-full h-full relative block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold"
            aria-label={`Ver ${displayTitle} en detalle`}
          >
            <img
              src={stableImageUrl}
              alt={displayTitle}
              loading="lazy"
              onError={handleImageError}
              className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-black/45 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-medium pointer-events-none">
              <Eye className="w-3.5 h-3.5" />
              <span>{aiEvaluation.hasAnalysis ? 'Ver lectura con IA' : 'Ampliar'}</span>
            </div>
          </button>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 dark:text-white/25 gap-1">
            <FileText className="w-5 h-5" />
            <span className="text-[10.5px]">Sin vista previa</span>
          </div>
        )}
      </div>

      {/* Title + Read-only Document Status */}
      <div className="flex items-start justify-between gap-2 pt-0.5">
        <h4
          className="text-xs font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2"
          title={displayTitle}
        >
          {displayTitle}
        </h4>

        <span
          className={clsx(
            'inline-flex items-center gap-1.5 text-[11.5px] font-semibold whitespace-nowrap shrink-0 select-none',
            statusIndicator.textClass,
          )}
        >
          <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', statusIndicator.dotClass)} />
          {statusIndicator.label}
        </span>
      </div>

      {/* Semantic AI Pre-Validation Status Row */}
      <div className="flex items-center justify-between gap-2">
        {aiEvaluation.state === 'pre_validated' ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 select-none">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>Pre-validado por IA</span>
            {aiEvaluation.confidencePercent !== null && (
              <span className="text-[10.5px] font-medium opacity-80 tabular-nums">
                ({aiEvaluation.confidencePercent}%)
              </span>
            )}
          </span>
        ) : aiEvaluation.state === 'needs_review' ? (
          <button
            type="button"
            onClick={() => stableImageUrl && setIsPreviewOpen(true)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
          >
            <AlertTriangle className="w-3 h-3 shrink-0" />
            <span>
              Revisar alertas IA
              {aiEvaluation.alerts.length > 0 ? ` (${aiEvaluation.alerts.length})` : ''}
            </span>
          </button>
        ) : (
          <span className="text-[11px] font-medium text-gray-400 dark:text-gray-500 select-none">
            Sin análisis IA
          </span>
        )}

        {aiEvaluation.hasAnalysis && stableImageUrl && (
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="text-[10.5px] font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            Ver datos
          </button>
        )}
      </div>

      {/* Dates + Inline Actions */}
      <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 min-w-0 truncate">
          {variant === 'wide' && issuedAt && (
            <span className="hidden sm:inline">
              Emitido {format(new Date(issuedAt), 'dd/MM/yyyy')}
            </span>
          )}
          {expiresAt ? (
            <span
              className={clsx(
                'inline-flex items-center gap-1 truncate',
                isExpired
                  ? 'text-red-600 dark:text-red-400 font-semibold'
                  : 'text-gray-500 dark:text-gray-400',
              )}
            >
              {isExpired && <AlertTriangle className="w-3 h-3 shrink-0" />}
              {isExpired ? 'Venció ' : 'Vence '}
              {format(new Date(expiresAt), 'dd/MM/yyyy')}
            </span>
          ) : (
            <span>Sin vencimiento</span>
          )}
        </div>

        {/* Inline Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {isExpired ? (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onGrantGracePeriod(id, displayTitle, graceUntil)}
                className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer disabled:opacity-50"
              >
                <CalendarClock className="w-3 h-3" />
                {hasActiveGrace ? 'Plazo' : 'Prórroga'}
              </button>
              {status !== 'rejected' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={triggerReject}
                  className="font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer disabled:opacity-50"
                >
                  Rechazar
                </button>
              )}
            </>
          ) : status === 'pending' ? (
            <>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onApprove(id)}
                className={clsx(
                  'inline-flex items-center gap-0.5 font-semibold cursor-pointer disabled:opacity-50 transition-colors',
                  aiEvaluation.canQuickApprove
                    ? 'px-2 py-0.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-obsidian dark:hover:bg-emerald-400'
                    : 'text-emerald-700 dark:text-emerald-400 hover:underline',
                )}
              >
                <Check className="w-3 h-3 stroke-[2.5]" />
                Aprobar
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={triggerReject}
                className="inline-flex items-center gap-0.5 font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer disabled:opacity-50"
              >
                <X className="w-3 h-3 stroke-[2.5]" />
                Rechazar
              </button>
            </>
          ) : status === 'approved' ? (
            <button
              type="button"
              disabled={isUpdating}
              onClick={triggerReject}
              className="font-semibold text-red-600/85 dark:text-red-400/90 hover:text-red-700 dark:hover:text-red-300 cursor-pointer disabled:opacity-50 transition-colors"
            >
              Rechazar
            </button>
          ) : (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => onApprove(id)}
              className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer disabled:opacity-50 transition-colors"
            >
              Aprobar
            </button>
          )}
        </div>
      </div>

      {/* Concise AI Discrepancy Alert Preview */}
      {aiEvaluation.state === 'needs_review' && aiEvaluation.alerts.length > 0 && status !== 'approved' && (
        <div className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 rounded-lg px-2.5 py-1.5 leading-snug">
          <p className="line-clamp-2">{aiEvaluation.alerts[0]}</p>
          {aiEvaluation.alerts.length > 1 && (
            <button
              type="button"
              onClick={() => stableImageUrl && setIsPreviewOpen(true)}
              className="mt-1 font-semibold text-amber-800 dark:text-champagne-gold hover:underline cursor-pointer"
            >
              +{aiEvaluation.alerts.length - 1} alerta(s) más · Ver comparativa
            </button>
          )}
        </div>
      )}

      {/* Contextual Document Notices */}
      {status === 'pending' && rejectionReason && (
        <p className="text-[11px] text-purple-700 dark:text-purple-300 bg-purple-50/70 dark:bg-purple-500/10 rounded-lg px-2.5 py-1.5 leading-snug">
          <span className="font-semibold">Re-enviado:</span> &quot;{rejectionReason}&quot;
        </p>
      )}

      {status === 'rejected' && rejectionReason && (
        <p className="text-[11px] text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-500/10 rounded-lg px-2.5 py-1.5 leading-snug">
          <span className="font-semibold">Motivo:</span> {rejectionReason}
        </p>
      )}

      {isExpired && hasActiveGrace && graceUntil && (
        <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-500/10 rounded-lg px-2.5 py-1.5 leading-snug">
          Prórroga activa hasta el <strong>{format(new Date(graceUntil), 'dd/MM/yyyy')}</strong>.
        </p>
      )}

      <DocumentImageModal
        isOpen={isPreviewOpen}
        imageUrl={stableImageUrl}
        title={displayTitle}
        onClose={() => setIsPreviewOpen(false)}
        onImageError={handleImageError}
        aiEvaluation={aiEvaluation}
        canApprove={!isExpired && status !== 'approved'}
        canReject={status !== 'rejected'}
        isUpdating={isUpdating}
        onApprove={() => onApprove(id)}
        onReject={triggerReject}
      />
    </div>
  );
};
