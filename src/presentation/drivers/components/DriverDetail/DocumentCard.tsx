import React, { useEffect, useRef, useState } from 'react';
import { format, isAfter, isBefore } from 'date-fns';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Eye,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { getImageCacheKey, getImageUrl } from '../../../../core/drivers/utils/getImageUrl';
import { Button } from '../../../components/common';
import { DocumentImageModal } from './DocumentImageModal';

const DOCUMENT_META: Record<string, { label: string }> = {
  dni: { label: 'DNI (frente y dorso)' },
  license_d1: { label: 'Licencia nacional (Clase D1)' },
  driver_license: { label: 'Licencia nacional de conducir' },
  insurance_policy: { label: 'Póliza de seguro vigente' },
  criminal_record_national: { label: 'Antecedentes penales (nacional)' },
  criminal_record_provincial: { label: 'Antecedentes penales (provincial)' },
  sex_offenses_registry: { label: 'Registro de ofensores sexuales' },
  vehicle_title: { label: 'Título de propiedad automotor' },
  itv: { label: 'Inspección técnica (ITV / RTO)' },
};

interface DocumentCardProps {
  id: string;
  type?: string;
  name?: string;
  documentType?: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  rejectionReason?: string;
  filePath: string;
  issuedAt?: string;
  expiresAt?: string;
  graceUntil?: string | null;
  isUpdating?: boolean;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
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
  isUpdating = false,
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

  return (
    <div
      className={clsx(
        'group relative rounded-2xl border p-4 transition-all duration-200 flex flex-col justify-between gap-3',
        isExpired && hasActiveGrace
          ? 'bg-amber-50/40 dark:bg-amber-950/10 border-amber-300/80 dark:border-amber-700/40'
          : isExpired
            ? 'bg-red-50/30 dark:bg-red-950/10 border-red-200 dark:border-red-900/40'
            : status === 'rejected'
              ? 'bg-white dark:bg-dark-card border-red-200/70 dark:border-red-900/30'
              : 'bg-gray-50/60 dark:bg-dark-card border-gray-200/80 dark:border-white/[0.08] hover:border-gray-300 dark:hover:border-white/15',
      )}
    >
      {/* Loading Overlay */}
      {isUpdating && (
        <div className="absolute inset-0 bg-white/75 dark:bg-obsidian/80 backdrop-blur-[1px] flex flex-col items-center justify-center z-20 rounded-2xl transition-opacity">
          <Loader2 className="w-5 h-5 animate-spin text-champagne-gold" />
          <span className="text-[11px] font-medium text-gray-600 dark:text-white/70 mt-1.5">
            Actualizando...
          </span>
        </div>
      )}

      {/* Header: Title + Read-only Status */}
      <div className="flex items-start justify-between gap-3">
        <h4
          className="text-[13.5px] font-semibold text-gray-900 dark:text-white leading-snug line-clamp-2"
          title={displayTitle}
        >
          {displayTitle}
        </h4>

        <span
          className={clsx(
            'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 select-none mt-0.5',
            statusIndicator.textClass,
          )}
        >
          <span className={clsx('w-1.5 h-1.5 rounded-full shrink-0', statusIndicator.dotClass)} />
          {statusIndicator.label}
        </span>
      </div>

      {/* Full-width Visual Preview */}
      <div className="w-full h-28 rounded-xl bg-gray-100 dark:bg-obsidian/80 border border-gray-200/80 dark:border-white/[0.07] overflow-hidden relative group/thumb">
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
            <div className="absolute inset-0 bg-black/35 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-medium pointer-events-none">
              <Eye className="w-4 h-4" />
              <span>Ver documento</span>
            </div>
          </button>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 dark:text-white/25 gap-1">
            <FileText className="w-5 h-5" />
            <span className="text-[11px]">Sin vista previa</span>
          </div>
        )}
      </div>

      {/* Dates Row */}
      <div className="flex items-center justify-between gap-2 text-[11.5px] tabular-nums">
        <span className="text-gray-500 dark:text-gray-400">
          {issuedAt ? `Emitido ${format(new Date(issuedAt), 'dd/MM/yyyy')}` : 'Sin fecha de emisión'}
        </span>

        {expiresAt ? (
          <span
            className={clsx(
              'font-medium inline-flex items-center gap-1',
              isExpired
                ? 'text-red-600 dark:text-red-400 font-semibold'
                : 'text-gray-600 dark:text-gray-300',
            )}
          >
            {isExpired && <AlertTriangle className="w-3 h-3 shrink-0" />}
            {isExpired ? 'Venció ' : 'Vence '}
            {format(new Date(expiresAt), 'dd/MM/yyyy')}
          </span>
        ) : (
          <span className="text-gray-400 dark:text-gray-500">Sin vencimiento</span>
        )}
      </div>

      {/* Contextual Notices */}
      {status === 'pending' && rejectionReason && (
        <div className="bg-purple-50/80 dark:bg-purple-500/10 border-l-2 border-purple-500 rounded-r-lg px-3 py-2 text-[11.5px] text-purple-800 dark:text-purple-300">
          <span className="font-semibold">Documento corregido y re-enviado.</span>{' '}
          <span className="opacity-85">Observación previa: &quot;{rejectionReason}&quot;</span>
        </div>
      )}

      {status === 'rejected' && rejectionReason && (
        <div className="bg-red-50/80 dark:bg-red-500/10 border-l-2 border-red-500 rounded-r-lg px-3 py-2 text-[11.5px] text-red-700 dark:text-red-300">
          <span className="font-semibold">Motivo del rechazo: </span>
          {rejectionReason}
        </div>
      )}

      {isExpired && hasActiveGrace && graceUntil && (
        <div className="bg-amber-50/90 dark:bg-amber-500/10 border-l-2 border-amber-500 rounded-r-lg px-3 py-2 text-[11.5px] text-amber-900 dark:text-amber-200">
          <span className="font-semibold">Plazo de gracia activo</span> hasta el{' '}
          <strong>{format(new Date(graceUntil), 'dd/MM/yyyy')}</strong>.
        </div>
      )}

      {isExpired && !hasActiveGrace && (
        <div className="bg-red-50/80 dark:bg-red-500/10 border-l-2 border-red-500 rounded-r-lg px-3 py-2 text-[11.5px] text-red-700 dark:text-red-300">
          Documento vencido: otorgá un plazo de gracia temporal o rechazalo para que suba el actualizado.
        </div>
      )}

      {/* Action Footer */}
      <div className="pt-2.5 border-t border-gray-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
        {isExpired ? (
          <div className={clsx('grid gap-2 w-full', status !== 'rejected' ? 'grid-cols-2' : 'grid-cols-1')}>
            <Button
              variant="warningOutline"
              size="sm"
              fullWidth
              disabled={isUpdating}
              onClick={() => onGrantGracePeriod(id, displayTitle, graceUntil)}
              leftIcon={<CalendarClock className="w-3.5 h-3.5" />}
            >
              {hasActiveGrace ? 'Modificar plazo' : 'Otorgar plazo'}
            </Button>
            {status !== 'rejected' && (
              <Button
                variant="dangerOutline"
                size="sm"
                fullWidth
                disabled={isUpdating}
                onClick={() => onReject(id)}
                leftIcon={<X className="w-3.5 h-3.5 stroke-[2.5]" />}
              >
                Rechazar
              </Button>
            )}
          </div>
        ) : status === 'pending' ? (
          <div className="grid grid-cols-2 gap-2 w-full">
            <Button
              variant="successOutline"
              size="sm"
              fullWidth
              disabled={isUpdating}
              onClick={() => onApprove(id)}
              leftIcon={<Check className="w-3.5 h-3.5 stroke-[2.5]" />}
            >
              Aprobar
            </Button>
            <Button
              variant="dangerOutline"
              size="sm"
              fullWidth
              disabled={isUpdating}
              onClick={() => onReject(id)}
              leftIcon={<X className="w-3.5 h-3.5 stroke-[2.5]" />}
            >
              Rechazar
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full">
            <span className="text-[11.5px] text-gray-400 dark:text-gray-500">Evaluado</span>
            {status === 'approved' ? (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onReject(id)}
                className="text-[11.5px] font-medium text-red-600/85 dark:text-red-400/90 hover:text-red-700 dark:hover:text-red-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cambiar a rechazar
              </button>
            ) : (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onApprove(id)}
                className="text-[11.5px] font-medium text-emerald-600/90 dark:text-emerald-400/90 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cambiar a aprobar
              </button>
            )}
          </div>
        )}
      </div>

      <DocumentImageModal
        isOpen={isPreviewOpen}
        imageUrl={stableImageUrl}
        title={displayTitle}
        onClose={() => setIsPreviewOpen(false)}
        onImageError={handleImageError}
      />
    </div>
  );
};
