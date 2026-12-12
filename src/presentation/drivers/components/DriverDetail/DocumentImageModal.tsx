import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  RotateCcw,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import clsx from 'clsx';
import type { AiDocumentEvaluation } from '../../../../core/drivers/utils/aiValidation.utils';
import { Button } from '../../../components/common';

interface DocumentImageModalProps {
  isOpen: boolean;
  imageUrl: string;
  title: string;
  onClose: () => void;
  onImageError?: () => void;
  aiEvaluation?: AiDocumentEvaluation;
  canApprove?: boolean;
  canReject?: boolean;
  isUpdating?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export const DocumentImageModal: React.FC<DocumentImageModalProps> = ({
  isOpen,
  imageUrl,
  title,
  onClose,
  onImageError,
  aiEvaluation,
  canApprove = false,
  canReject = false,
  isUpdating = false,
  onApprove,
  onReject,
}) => {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  const handleClose = () => {
    setZoom(1);
    onClose();
  };

  const handleZoomIn = () =>
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  const handleZoomOut = () =>
    setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  const handleResetZoom = () => setZoom(1);

  const showSidePanel = Boolean(aiEvaluation);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Vista previa de ${title}`}
      onClick={handleClose}
    >
      {/* Top Toolbar */}
      <div
        className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 bg-white dark:bg-obsidian border-b border-gray-200 dark:border-white/10 text-gray-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <h3 className="text-sm font-semibold truncate">{title}</h3>
          {aiEvaluation && (
            <span
              className={clsx(
                'hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0',
                aiEvaluation.state === 'pre_validated' &&
                  'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30',
                aiEvaluation.state === 'needs_review' &&
                  'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30',
                aiEvaluation.state === 'none' &&
                  'bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/15',
              )}
            >
              {aiEvaluation.state === 'pre_validated' ? (
                <>
                  <Sparkles className="w-3 h-3" />
                  Pre-validado por IA
                  {aiEvaluation.confidencePercent !== null && ` (${aiEvaluation.confidencePercent}%)`}
                </>
              ) : aiEvaluation.state === 'needs_review' ? (
                <>
                  <AlertTriangle className="w-3 h-3" />
                  Revisar alertas IA
                  {aiEvaluation.confidencePercent !== null && ` (${aiEvaluation.confidencePercent}%)`}
                </>
              ) : (
                <>
                  <Info className="w-3 h-3" />
                  Sin análisis IA
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Alejar imagen"
            title="Alejar"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="text-xs font-medium text-gray-600 dark:text-gray-300 w-12 text-center select-none tabular-nums">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Acercar imagen"
            title="Acercar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleResetZoom}
            disabled={zoom === 1}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Restablecer zoom"
            title="Restablecer zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
            aria-label="Abrir imagen en una pestaña nueva"
            title="Abrir en pestaña nueva"
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <div className="w-px h-5 bg-gray-200 dark:bg-white/15 mx-1" />

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Cerrar vista previa"
            title="Cerrar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Image Viewport */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 min-h-[45vh]">
          <img
            src={imageUrl}
            alt={title}
            onClick={(e) => e.stopPropagation()}
            onError={onImageError}
            style={{ transform: `scale(${zoom})` }}
            className="max-w-full max-h-[78vh] object-contain rounded-xl shadow-2xl transition-transform duration-150 select-none bg-obsidian"
          />
        </div>

        {/* Side AI Extraction & Comparison Panel */}
        {showSidePanel && aiEvaluation && (
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full lg:w-[380px] xl:w-[410px] shrink-0 bg-white dark:bg-dark-surface border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-dark-border flex flex-col max-h-[45vh] lg:max-h-full overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Status summary block */}
              <div
                className={clsx(
                  'rounded-xl border p-3.5 space-y-1.5',
                  aiEvaluation.state === 'pre_validated' &&
                    'bg-emerald-50/80 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30',
                  aiEvaluation.state === 'needs_review' &&
                    'bg-amber-50/80 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
                  aiEvaluation.state === 'none' &&
                    'bg-gray-50 dark:bg-dark-card border-gray-200 dark:border-dark-border',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={clsx(
                      'inline-flex items-center gap-1.5 text-xs font-bold',
                      aiEvaluation.state === 'pre_validated' &&
                        'text-emerald-800 dark:text-emerald-300',
                      aiEvaluation.state === 'needs_review' &&
                        'text-amber-900 dark:text-amber-300',
                      aiEvaluation.state === 'none' && 'text-gray-700 dark:text-gray-200',
                    )}
                  >
                    {aiEvaluation.state === 'pre_validated' ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" /> Pre-validado por IA
                      </>
                    ) : aiEvaluation.state === 'needs_review' ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" /> Revisar alertas IA
                      </>
                    ) : (
                      <>
                        <Info className="w-3.5 h-3.5" /> Sin análisis IA
                      </>
                    )}
                  </span>

                  {aiEvaluation.confidencePercent !== null && (
                    <span className="text-xs font-bold tabular-nums text-gray-800 dark:text-white">
                      {aiEvaluation.confidencePercent}% confianza
                    </span>
                  )}
                </div>

                <p className="text-[11.5px] text-gray-600 dark:text-gray-300 leading-relaxed">
                  {aiEvaluation.state === 'pre_validated'
                    ? 'Lectura legible con alta confianza y sin discrepancias detectadas frente al legajo.'
                    : aiEvaluation.state === 'needs_review'
                      ? 'Se detectaron alertas o diferencias que requieren verificación visual antes de aprobar.'
                      : 'Documento histórico o cargado manualmente sin análisis automático de IA.'}
                </p>
              </div>

              {/* Alerts list */}
              {aiEvaluation.alerts.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                    Discrepancias y alertas ({aiEvaluation.alerts.length})
                  </h4>
                  <ul className="space-y-1.5">
                    {aiEvaluation.alerts.map((alertMsg, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-red-200/80 dark:border-red-500/25 bg-red-50/70 dark:bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-200 flex items-start gap-2"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">{alertMsg}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted vs Declared Comparison Table */}
              {aiEvaluation.comparisons.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Lectura con IA vs Declarado
                  </h4>

                  <div className="rounded-xl border border-gray-200/80 dark:border-dark-border divide-y divide-gray-100 dark:divide-white/[0.06] overflow-hidden">
                    {aiEvaluation.comparisons.map((row) => (
                      <div
                        key={row.key}
                        className={clsx(
                          'p-3 space-y-1.5',
                          row.status === 'mismatch' && 'bg-red-50/60 dark:bg-red-500/10',
                          row.status === 'match' && 'bg-white dark:bg-dark-card/40',
                          row.status === 'info' && 'bg-white dark:bg-dark-card/40',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                            {row.label}
                          </span>
                          {row.status === 'match' && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" /> Coincide
                            </span>
                          )}
                          {row.status === 'mismatch' && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-red-600 dark:text-red-400">
                              <AlertTriangle className="w-3 h-3" /> {row.note || 'Diferencia'}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                          <div className="rounded-lg bg-gray-50 dark:bg-obsidian/60 px-2.5 py-1.5 border border-gray-100 dark:border-white/[0.05]">
                            <span className="block text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              Detectado por IA
                            </span>
                            <span
                              className={clsx(
                                'font-semibold break-all',
                                row.status === 'mismatch'
                                  ? 'text-red-700 dark:text-red-300'
                                  : 'text-gray-900 dark:text-white',
                              )}
                            >
                              {row.aiValue || '—'}
                            </span>
                          </div>

                          <div className="rounded-lg bg-gray-50 dark:bg-obsidian/60 px-2.5 py-1.5 border border-gray-100 dark:border-white/[0.05]">
                            <span className="block text-[10px] uppercase tracking-wider text-gray-400 dark:text-gray-500">
                              Declarado
                            </span>
                            <span className="font-semibold text-gray-800 dark:text-gray-200 break-all">
                              {row.declaredValue || '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Direct human decision footer inside viewer */}
            {(canApprove || canReject) && (
              <div className="p-4 border-t border-gray-200 dark:border-dark-border bg-gray-50/70 dark:bg-obsidian/60 flex items-center gap-2.5">
                {canApprove && onApprove && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    fullWidth
                    className="!rounded-full"
                    disabled={isUpdating}
                    leftIcon={<Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    onClick={() => {
                      onApprove();
                      handleClose();
                    }}
                  >
                    Aprobar documento
                  </Button>
                )}
                {canReject && onReject && (
                  <Button
                    type="button"
                    variant="dangerOutline"
                    size="sm"
                    fullWidth
                    className="!rounded-full"
                    disabled={isUpdating}
                    leftIcon={<X className="w-3.5 h-3.5 stroke-[2.5]" />}
                    onClick={() => {
                      handleClose();
                      onReject();
                    }}
                  >
                    Rechazar
                  </Button>
                )}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>,
    document.body,
  );
};
