import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Check, FileSearch, SkipForward, ZoomIn } from 'lucide-react';
import { Button, Card } from '../../components/common';
import { DocumentImageModal } from '../../drivers/components/DriverDetail/DocumentImageModal';
import { getImageCacheKey, getImageUrl } from '../../../core/drivers/utils/getImageUrl';
import {
  getDriverGenderLabel,
  type GenderVerificationQueueItem,
} from '../../../core/drivers/interfaces/gender-verification.interface';

interface GenderQueueCardProps {
  driver: GenderVerificationQueueItem;
  isValidating?: boolean;
  onValidate: (driver: GenderVerificationQueueItem) => void;
  onSkip: (driver: GenderVerificationQueueItem) => void;
}

export const GenderQueueCard: React.FC<GenderQueueCardProps> = ({
  driver,
  isValidating = false,
  onValidate,
  onSkip,
}) => {
  const [zoomOpen, setZoomOpen] = useState(false);
  const imageUrl = driver.dni ? getImageUrl(driver.dni.file_url) : '';
  const hasDni = Boolean(imageUrl);

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
            {driver.full_name}
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Postulado el {format(new Date(driver.created_at), 'dd/MM/yyyy')} ·{' '}
            <Link
              to={`/conductores/${driver.driver_id}`}
              className="font-semibold text-champagne-gold hover:underline"
            >
              Ver legajo
            </Link>
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-white/40">
            Género declarado
          </p>
          <p
            className="text-2xl font-bold text-gray-900 dark:text-champagne-gold"
            data-testid="declared-gender"
          >
            {getDriverGenderLabel(driver.gender)}
          </p>
        </div>
      </div>

      {hasDni ? (
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          className="group relative w-full rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 bg-obsidian/5 dark:bg-obsidian cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold"
          aria-label="Ampliar foto del DNI"
        >
          <img
            key={getImageCacheKey(imageUrl)}
            src={imageUrl}
            alt={`DNI de ${driver.full_name}`}
            className="w-full max-h-[55vh] object-contain"
          />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white opacity-90 group-hover:opacity-100">
            <ZoomIn className="w-3.5 h-3.5" /> Ampliar
          </span>
        </button>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 dark:border-white/15 py-12 text-sm text-gray-500 dark:text-gray-400">
          <FileSearch className="w-8 h-8" />
          Este chofer todavía no subió el DNI.
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          type="button"
          variant="success"
          size="lg"
          className="flex-1"
          leftIcon={<Check className="w-4 h-4 stroke-[3]" />}
          isLoading={isValidating}
          disabled={!hasDni}
          onClick={() => onValidate(driver)}
        >
          Coincide
        </Button>
        <Button
          type="button"
          variant="warningOutline"
          size="lg"
          className="sm:w-56"
          leftIcon={<SkipForward className="w-4 h-4" />}
          onClick={() => onSkip(driver)}
        >
          No coincide
        </Button>
      </div>

      <p className="text-[11px] text-gray-400 dark:text-white/40 text-center">
        Atajos: <kbd>Enter</kbd> o <kbd>→</kbd> coincide · <kbd>N</kbd> no coincide
      </p>

      <DocumentImageModal
        isOpen={zoomOpen}
        imageUrl={imageUrl}
        title={`DNI de ${driver.full_name}`}
        onClose={() => setZoomOpen(false)}
      />
    </Card>
  );
};
