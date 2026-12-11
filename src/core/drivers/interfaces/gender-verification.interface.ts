export type DriverGender = 'MASCULINO' | 'FEMENINO' | 'OTRO';

export const DRIVER_GENDER_LABELS: Record<DriverGender, string> = {
  MASCULINO: 'Masculino',
  FEMENINO: 'Femenino',
  OTRO: 'Otro',
};

export const getDriverGenderLabel = (gender?: string | null): string =>
  gender ? DRIVER_GENDER_LABELS[gender as DriverGender] ?? gender : 'Sin declarar';

export interface GenderVerificationQueueItem {
  driver_id: string;
  full_name: string;
  gender: DriverGender;
  approval_status: string;
  created_at: string;
  dni: {
    document_id: string;
    file_url: string;
    status: string;
  } | null;
}

export interface GenderVerificationQueue {
  drivers: GenderVerificationQueueItem[];
  total: number;
}

/** Valida enviando el género que el admin está mirando, o quita la validación. */
export type GenderVerificationPayload =
  | { verified: true; gender: DriverGender }
  | { verified: false };

export interface GenderVerificationResult {
  driver_id: string;
  gender: DriverGender;
  gender_verified_at: string | null;
  gender_verified_by: string | null;
}

export const DRIVER_GENDER_CHANGED_MESSAGE = 'El género cambió mientras lo revisabas';
