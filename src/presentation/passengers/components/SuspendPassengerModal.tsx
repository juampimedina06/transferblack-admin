import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, X } from 'lucide-react';
import { Button, Textarea } from '../../components/common';
import type { PassengerActiveTrip } from '../../../core/passengers/interfaces/passenger.interface';

const ACTIVE_TRIP_STATUS_LABELS: Record<string, string> = {
  searching: 'Buscando chofer',
  assigned: 'Chofer asignado',
  driver_arriving: 'Chofer en camino',
  driver_arrived: 'Chofer en el origen',
  in_progress: 'En viaje',
};

const suspendSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'El motivo debe tener al menos 3 caracteres')
    .max(500, 'El motivo no puede superar los 500 caracteres'),
});

type SuspendFormData = z.infer<typeof suspendSchema>;

interface SuspendPassengerModalProps {
  isOpen: boolean;
  passengerName: string;
  isSubmitting?: boolean;
  /** Viaje en curso del pasajero: se avisa antes de suspender, porque no se cancela. */
  activeTrip?: PassengerActiveTrip | null;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export const SuspendPassengerModal: React.FC<SuspendPassengerModalProps> = ({
  isOpen,
  passengerName,
  isSubmitting = false,
  activeTrip = null,
  onClose,
  onSubmit,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SuspendFormData>({ resolver: zodResolver(suspendSchema) });

  if (!isOpen) return null;

  const close = onClose;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-obsidian border border-white/10 rounded-xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-white/10">
          <h3 className="text-white font-semibold text-sm">Suspender cuenta de {passengerName}</h3>
          <button type="button" onClick={close} className="text-white/50 hover:text-white transition-colors cursor-pointer" aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((data) => onSubmit(data.reason))}
          className="p-4 flex flex-col gap-4"
        >
          <p className="text-xs text-white/60">
            La cuenta queda bloqueada y se cierran todas sus sesiones. Podés reactivarla después.
          </p>
          {activeTrip ? (
            <div className="flex gap-2.5 rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <div className="flex flex-col gap-1">
                <span className="font-semibold">
                  Tiene un viaje en curso ({ACTIVE_TRIP_STATUS_LABELS[activeTrip.status] ?? activeTrip.status})
                </span>
                <span className="text-amber-200/80">
                  Suspender no cancela el viaje: el chofer lo sigue, pero la app del pasajero se cierra. Si hace falta,
                  cancelalo primero desde Viajes.
                </span>
              </div>
            </div>
          ) : null}
          <Textarea
            label="Motivo de la suspensión"
            {...register('reason')}
            rows={4}
            maxLength={500}
            placeholder="Contá por qué se suspende la cuenta..."
            error={errors.reason?.message}
          />
          <div className="flex justify-end gap-2.5 mt-1">
            <Button type="button" variant="ghost" size="sm" onClick={close} className="text-white/70 hover:text-white">
              Cancelar
            </Button>
            <Button type="submit" variant="danger" size="sm" isLoading={isSubmitting}>
              Suspender cuenta
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
