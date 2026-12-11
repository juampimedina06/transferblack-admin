import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { Button, Card } from '../components/common';
import { GenderQueueCard } from './components/GenderQueueCard';
import { useGenderVerificationQueue } from './hooks/useGenderVerificationQueue';
import { useSetGenderVerification } from './hooks/useSetGenderVerification';
import {
  getDriverGenderLabel,
  type GenderVerificationQueueItem,
} from '../../core/drivers/interfaces/gender-verification.interface';

const QUEUE_LIMIT = 20;

const isTypingTarget = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  if (!el?.tagName) return false;
  return ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(el.tagName) || el.isContentEditable;
};

export const GenderVerificationScreen: React.FC = () => {
  const { data, isLoading, isError, refetch } = useGenderVerificationQueue(QUEUE_LIMIT);
  const setVerification = useSetGenderVerification();
  // "No coincide" solo oculta al chofer en esta sesión: el backend no tiene estado "rechazado".
  const [skipped, setSkipped] = useState<GenderVerificationQueueItem[]>([]);
  // Choferes cuya validación sigue en vuelo: no deben reaparecer si la cola se refresca antes de que termine.
  const [inFlight, setInFlight] = useState<Set<string>>(new Set());

  const skippedIds = useMemo(() => new Set(skipped.map((d) => d.driver_id)), [skipped]);
  const visible = useMemo(
    () => (data?.drivers ?? []).filter((d) => !skippedIds.has(d.driver_id) && !inFlight.has(d.driver_id)),
    [data, skippedIds, inFlight],
  );
  const current = visible[0];
  const total = data?.total ?? 0;

  const handleValidate = useCallback(
    (driver: GenderVerificationQueueItem) => {
      if (!driver.dni) return;
      setInFlight((prev) => new Set(prev).add(driver.driver_id));
      setVerification.mutate(
        { driverId: driver.driver_id, payload: { verified: true, gender: driver.gender } },
        {
          onSettled: () =>
            setInFlight((prev) => {
              const next = new Set(prev);
              next.delete(driver.driver_id);
              return next;
            }),
        },
      );
    },
    [setVerification],
  );

  const handleSkip = useCallback((driver: GenderVerificationQueueItem) => {
    setSkipped((prev) => (prev.some((d) => d.driver_id === driver.driver_id) ? prev : [...prev, driver]));
  }, []);

  useEffect(() => {
    if (!current) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
      if (event.key === 'Enter' || event.key === 'ArrowRight') {
        event.preventDefault();
        handleValidate(current);
      } else if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        handleSkip(current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, handleValidate, handleSkip]);

  return (
    <div className="flex flex-col gap-5 w-full max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3">
        <h1 className="text-[18px] font-semibold text-gray-900 dark:text-white tracking-tight">
          Validar género
        </h1>
        {data && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10">
            <AnimatedNumber value={total} /> {total === 1 ? 'pendiente' : 'pendientes'}
          </span>
        )}
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        Mirá el DNI y confirmá que el género declarado coincide. Si no coincide, pedile al chofer
        que corrija su género y lo vas a ver de nuevo en la cola.
      </p>

      {isLoading && (
        <Card className="h-80 animate-pulse" aria-busy="true">
          <span className="sr-only">Cargando…</span>
        </Card>
      )}

      {isError && (
        <Card className="text-center">
          <p className="text-sm text-red-600 dark:text-red-400">No pudimos cargar la cola de validación.</p>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
            Reintentar
          </Button>
        </Card>
      )}

      {data && current && (
        <GenderQueueCard
          key={current.driver_id}
          driver={current}
          onValidate={handleValidate}
          onSkip={handleSkip}
        />
      )}

      {data && !current && skipped.length === 0 && (
        <Card className="flex flex-col items-center gap-2 py-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500" />
          <p className="text-base font-semibold text-gray-900 dark:text-white">
            No hay géneros pendientes de validar
          </p>
        </Card>
      )}

      {data && !current && skipped.length > 0 && (
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-base font-semibold text-gray-900 dark:text-white">
            Revisaste todos los pendientes de esta tanda
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setSkipped([])}
          >
            Volver a mostrar los que no coincidían
          </Button>
        </Card>
      )}

      {skipped.length > 0 && (
        <Card className="!p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
            No coinciden (esta sesión)
          </p>
          <ul className="flex flex-col divide-y divide-gray-100 dark:divide-dark-border">
            {skipped.map((d) => (
              <li key={d.driver_id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="truncate text-gray-800 dark:text-white">
                  {d.full_name}{' '}
                  <span className="text-gray-500 dark:text-gray-400">
                    · declaró {getDriverGenderLabel(d.gender)}
                  </span>
                </span>
                <span className="flex items-center gap-3 shrink-0">
                  <Link
                    to={`/conductores/${d.driver_id}`}
                    className="text-xs font-semibold text-champagne-gold hover:underline"
                  >
                    Ver legajo
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSkipped((prev) => prev.filter((s) => s.driver_id !== d.driver_id))}
                    className="text-xs text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white cursor-pointer"
                  >
                    Revisar de nuevo
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

export default GenderVerificationScreen;
