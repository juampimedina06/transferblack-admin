import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { evaluateDocumentAi, type AiDocumentEvaluation } from '../../../core/drivers/utils/aiValidation.utils';
import {
  VEHICLE_CHANGE_DOC_LABELS,
  VEHICLE_CHANGE_DOCUMENT_TYPES,
  type VehicleChangeDocument,
} from '../../../core/vehicleChanges/interfaces/vehicle-change.interface';
import { DocumentImageModal } from '../../drivers/components/DriverDetail/DocumentImageModal';

interface VehicleChangeDocsGridProps {
  documents: VehicleChangeDocument[];
  requestedPlate: string;
}

function isPdfResource(filePath: string, fileUrl: string | null): boolean {
  const pathLower = filePath.toLowerCase();
  const urlLower = (fileUrl ?? '').toLowerCase().split('?')[0];
  return pathLower.endsWith('.pdf') || urlLower.endsWith('.pdf');
}

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

interface PreviewModalState {
  imageUrl: string;
  title: string;
  aiEvaluation: AiDocumentEvaluation;
}

export const VehicleChangeDocsGrid: React.FC<VehicleChangeDocsGridProps> = ({
  documents,
  requestedPlate,
}) => {
  const [previewModal, setPreviewModal] = useState<PreviewModalState | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [nowMs] = useState(() => Date.now());

  const docByType = new Map<string, VehicleChangeDocument>();
  for (const doc of documents) {
    docByType.set(doc.documentType, doc);
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {VEHICLE_CHANGE_DOCUMENT_TYPES.map((docType) => {
          const doc = docByType.get(docType) ?? null;
          const label = VEHICLE_CHANGE_DOC_LABELS[docType] ?? docType;

          if (!doc) {
            return (
              <div
                key={docType}
                className="tb-admin-card rounded-2xl p-4 flex flex-col justify-between gap-3 border-dashed opacity-80"
              >
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white">{label}</h4>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    Documento no adjuntado
                  </span>
                </div>
                <div className="aspect-[16/10] rounded-xl border border-dashed border-gray-300 dark:border-white/15 flex items-center justify-center text-xs text-gray-400">
                  Sin archivo
                </div>
              </div>
            );
          }

          const isPdf = isPdfResource(doc.filePath, doc.fileUrl);
          const isVehicleTitle = docType === 'vehicle_title';
          const isExpired =
            !isVehicleTitle && doc.expiresAt ? new Date(doc.expiresAt).getTime() < nowMs : false;

          const aiEval = evaluateDocumentAi(doc.aiValidation, {
            documentType: doc.documentType,
            declaredDocumentNumber: doc.documentNumber,
            declaredPlate: requestedPlate,
            declaredIssuedAt: doc.issuedAt,
            declaredExpiresAt: doc.expiresAt,
            docStatus: doc.status,
            isExpired,
          });

          const issuedLabel = formatShortDate(doc.issuedAt);
          const expiresLabel = formatShortDate(doc.expiresAt);
          const canPreviewImage = Boolean(doc.fileUrl) && !isPdf && !brokenImages[doc.id];

          return (
            <div key={doc.id} className="tb-admin-card rounded-2xl p-4 flex flex-col gap-3">
              {/* Header + AI Status */}
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-gray-900 dark:text-white leading-snug">{label}</h4>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium shrink-0 text-gray-600 dark:text-gray-300">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        doc.status === 'approved'
                          ? 'bg-emerald-500'
                          : doc.status === 'rejected'
                            ? 'bg-red-500'
                            : 'bg-amber-400'
                      }`}
                    />
                    {doc.status === 'approved'
                      ? 'Aprobado'
                      : doc.status === 'rejected'
                        ? 'Rechazado'
                        : 'Pendiente'}
                  </span>
                </div>

                {/* Neutral AI Pre-validation indicator */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {aiEval.state === 'pre_validated' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <Sparkles className="w-3 h-3" />
                      Pre-validado por IA
                      {aiEval.confidencePercent !== null ? ` (${aiEval.confidencePercent}%)` : ''}
                    </span>
                  )}
                  {aiEval.state === 'needs_review' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-3 h-3" />
                      Revisar alertas IA ({aiEval.alerts.length})
                    </span>
                  )}
                  {aiEval.state === 'none' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-white/[0.06] border border-gray-200 dark:border-white/10 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:text-gray-400">
                      Sin análisis IA
                    </span>
                  )}
                </div>
              </div>

              {/* Thumbnail / PDF preview */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-neutral-950 group">
                {canPreviewImage && doc.fileUrl ? (
                  <>
                    <img
                      src={doc.fileUrl}
                      alt={label}
                      loading="lazy"
                      onError={() => setBrokenImages((prev) => ({ ...prev, [doc.id]: true }))}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewModal({
                          imageUrl: doc.fileUrl!,
                          title: label,
                          aiEvaluation: aiEval,
                        })
                      }
                      className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/45 transition-colors"
                    >
                      <span className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1.5 rounded-full bg-neutral-950/90 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white shadow-lg transition-opacity">
                        <Eye className="w-3.5 h-3.5 text-champagne-gold" />
                        Inspeccionar
                      </span>
                    </button>
                  </>
                ) : isPdf && doc.fileUrl ? (
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center hover:bg-gray-200/60 dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-champagne-gold/15 text-champagne-gold border border-champagne-gold/30">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-gray-800 dark:text-white inline-flex items-center gap-1">
                      Abrir documento PDF
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-gray-400 text-xs">
                    <FileText className="w-6 h-6 opacity-50" />
                    <span>Vista previa no disponible</span>
                  </div>
                )}
              </div>

              {/* Dates & Number */}
              <div className="space-y-1 text-[11px] text-gray-600 dark:text-gray-300">
                {doc.documentNumber && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500 dark:text-gray-400">N° registrado</span>
                    <span className="font-mono font-semibold truncate">{doc.documentNumber}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Emisión
                  </span>
                  <span>{issuedLabel ?? '—'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Vencimiento
                  </span>
                  <span
                    className={
                      isExpired
                        ? 'font-bold text-red-600 dark:text-red-400'
                        : isVehicleTitle && !expiresLabel
                          ? 'text-gray-500 dark:text-gray-400'
                          : 'font-medium'
                    }
                  >
                    {isVehicleTitle && !expiresLabel
                      ? 'Sin vencimiento'
                      : expiresLabel
                        ? `${expiresLabel}${isExpired ? ' (Vencido)' : ''}`
                        : '—'}
                  </span>
                </div>
              </div>

              {/* AI Alerts list */}
              {aiEval.alerts.length > 0 && (
                <div className="rounded-xl border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-2.5 space-y-1">
                  {aiEval.alerts.slice(0, 3).map((alert, idx) => (
                    <p
                      key={idx}
                      className="text-[11px] leading-snug text-amber-900 dark:text-amber-200 flex items-start gap-1.5"
                    >
                      <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <span>{alert}</span>
                    </p>
                  ))}
                </div>
              )}

              {/* Existing rejection reason if any */}
              {doc.rejectionReason && (
                <div className="rounded-xl border border-red-300/60 dark:border-red-500/30 bg-red-50/70 dark:bg-red-500/10 p-2.5 text-[11px] text-red-700 dark:text-red-300 flex items-start gap-1.5">
                  <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{doc.rejectionReason}</span>
                </div>
              )}

              {/* Quick open action for images */}
              {canPreviewImage && doc.fileUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewModal({
                      imageUrl: doc.fileUrl!,
                      title: label,
                      aiEvaluation: aiEval,
                    })
                  }
                  className="mt-auto tb-btn-rhodium w-full inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all"
                >
                  <Eye className="w-3.5 h-3.5 text-champagne-gold" />
                  Ver documento y detalle IA
                </button>
              )}
            </div>
          );
        })}
      </div>

      {previewModal && (
        <DocumentImageModal
          isOpen={Boolean(previewModal)}
          imageUrl={previewModal.imageUrl}
          title={previewModal.title}
          aiEvaluation={previewModal.aiEvaluation}
          onClose={() => setPreviewModal(null)}
        />
      )}
    </>
  );
};
