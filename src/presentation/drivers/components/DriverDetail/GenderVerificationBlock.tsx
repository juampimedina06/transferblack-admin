import React from 'react';
import { format } from 'date-fns';
import { Check } from 'lucide-react';
import { useSetGenderVerification } from '../../../genderVerification/hooks/useSetGenderVerification';
import {
  getDriverGenderLabel,
  type DriverGender,
} from '../../../../core/drivers/interfaces/gender-verification.interface';

interface GenderVerificationBlockProps {
  driverId: string;
  gender?: DriverGender | null;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const GenderVerificationBlock: React.FC<GenderVerificationBlockProps> = ({
  driverId,
  gender,
  verifiedAt,
  verifiedBy,
}) => {
  const mutation = useSetGenderVerification();
  const isVerified = Boolean(verifiedAt);
  const byLabel = verifiedBy && !UUID_RE.test(verifiedBy) ? ` por ${verifiedBy}` : '';

  const handleValidate = () => {
    if (!gender) return;
    mutation.mutate({ driverId, payload: { verified: true, gender } });
  };

  const handleRemove = () => {
    if (!window.confirm('¿Quitar la validación del género de este chofer?')) return;
    mutation.mutate({ driverId, payload: { verified: false } });
  };

  return (
    <div className="tb-admin-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Género declarado
        </p>
        <p className="text-sm text-gray-900 dark:text-white mt-0.5 flex flex-wrap items-center gap-x-1.5">
          <span className="font-bold">{getDriverGenderLabel(gender)}</span>
          {gender ? (
            isVerified ? (
              <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
                · validado{byLabel} el {format(new Date(verifiedAt as string), 'dd/MM/yyyy')}
              </span>
            ) : (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                · pendiente de validar
              </span>
            )
          ) : (
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400">
              · todavía no declaró su género
            </span>
          )}
        </p>
      </div>

      {gender &&
        (isVerified ? (
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={handleRemove}
            className="px-4 py-1.5 rounded-full text-xs font-semibold border border-gray-200 dark:border-white/15 bg-white/80 dark:bg-dark-card/70 text-gray-700 dark:text-gray-200 hover:border-red-300 hover:text-red-600 dark:hover:border-red-500/40 dark:hover:text-red-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Quitar validación
          </button>
        ) : (
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={handleValidate}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-obsidian dark:hover:bg-emerald-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            Validar género
          </button>
        ))}
    </div>
  );
};
