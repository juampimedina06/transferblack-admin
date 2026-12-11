import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, Sparkles, X } from 'lucide-react';
import { Button, Textarea } from '../../../components/common';

const rejectionSchema = z.object({
  reason: z.string().min(10, 'El motivo debe tener al menos 10 caracteres'),
});

type RejectionFormData = z.infer<typeof rejectionSchema>;

interface RejectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  title: string;
  suggestedReason?: string;
  aiAlerts?: string[];
}

export const RejectionModal: React.FC<RejectionModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  suggestedReason = '',
  aiAlerts = [],
}) => {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RejectionFormData>({
    resolver: zodResolver(rejectionSchema),
    defaultValues: { reason: suggestedReason },
  });

  useEffect(() => {
    if (isOpen) {
      reset({ reason: suggestedReason });
    }
  }, [isOpen, suggestedReason, reset]);

  if (!isOpen) return null;

  const handleFormSubmit = (data: RejectionFormData) => {
    onSubmit(data.reason);
    reset({ reason: '' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="tb-admin-card rounded-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100 dark:border-white/10">
          <h3 className="text-gray-900 dark:text-white font-semibold text-sm">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="text-gray-400 hover:text-gray-700 dark:text-white/50 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-5 flex flex-col gap-4">
          {aiAlerts.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-500/10 p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Alertas detectadas por IA (clic para usar como motivo)</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {aiAlerts.slice(0, 4).map((alertMsg, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setValue('reason', alertMsg, { shouldValidate: true, shouldDirty: true })
                    }
                    className="text-left text-[11.5px] leading-snug px-2.5 py-1.5 rounded-lg border border-amber-200/80 dark:border-amber-500/25 bg-white/80 dark:bg-dark-card/70 text-amber-950 dark:text-amber-200 hover:border-amber-400 dark:hover:border-amber-400/60 transition-colors flex items-start gap-1.5 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{alertMsg}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <Textarea
            label="Motivo del rechazo"
            {...register('reason')}
            rows={4}
            placeholder="Explicá detalladamente por qué se rechaza el documento..."
            error={errors.reason?.message}
          />

          <div className="flex justify-end gap-2.5 mt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger" size="sm" isLoading={isSubmitting}>
              Confirmar rechazo
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
