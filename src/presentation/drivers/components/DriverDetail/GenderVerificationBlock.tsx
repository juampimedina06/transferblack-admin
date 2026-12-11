import React from 'react';
import { format } from 'date-fns';
import { Check, ShieldCheck, ShieldOff } from 'lucide-react';
import { Badge, Button } from '../../../components/common';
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-white/10 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-white/40">
            Género declarado
          </p>
          <p className="text-sm font-bold text-gray-900 dark:text-white">{getDriverGenderLabel(gender)}</p>
        </div>
        {gender &&
          (isVerified ? (
            <Badge variant="success" dot>
              Validado{byLabel} el {format(new Date(verifiedAt as string), 'dd/MM/yyyy')}
            </Badge>
          ) : (
            <Badge variant="warning" dot>
              Pendiente de validar
            </Badge>
          ))}
      </div>

      {gender &&
        (isVerified ? (
          <Button
            type="button"
            variant="dangerOutline"
            size="sm"
            leftIcon={<ShieldOff className="w-3.5 h-3.5" />}
            isLoading={mutation.isPending}
            onClick={handleRemove}
          >
            Quitar validación
          </Button>
        ) : (
          <Button
            type="button"
            variant="success"
            size="sm"
            leftIcon={<Check className="w-3.5 h-3.5 stroke-[3]" />}
            isLoading={mutation.isPending}
            onClick={handleValidate}
          >
            Validar género
          </Button>
        ))}
      {!gender && (
        <span className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
          <ShieldCheck className="w-3.5 h-3.5" /> El chofer todavía no declaró su género.
        </span>
      )}
    </div>
  );
};
