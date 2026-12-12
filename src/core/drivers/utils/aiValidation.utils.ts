import { format } from 'date-fns';
import type {
  DocumentAiValidation,
  DriverDocument,
  VehicleDocument,
} from '../interfaces/driver-detail.interface';

export type AiValidationBadgeState = 'pre_validated' | 'needs_review' | 'none';

export interface AiComparisonRow {
  key: string;
  label: string;
  aiValue: string | null;
  declaredValue: string | null;
  status: 'match' | 'mismatch' | 'info';
  note?: string;
}

export interface AiDocumentEvaluation {
  state: AiValidationBadgeState;
  hasAnalysis: boolean;
  confidencePercent: number | null;
  alerts: string[];
  comparisons: AiComparisonRow[];
  suggestedRejectionReason: string;
  canQuickApprove: boolean;
}

export interface DeclaredContext {
  documentType?: string;
  declaredDocumentNumber?: string | null;
  declaredPlate?: string | null;
  declaredIssuedAt?: string | null;
  declaredExpiresAt?: string | null;
  docStatus?: 'pending' | 'approved' | 'rejected' | 'expired';
  isExpired?: boolean;
}

const QUALITY_ISSUE_LABELS: Record<string, string> = {
  blurry: 'Imagen borrosa',
  glare: 'Reflejo o brillo sobre los datos',
  cropped: 'Documento recortado',
  dark: 'Poca iluminación',
  low_resolution: 'Baja resolución',
  unreadable: 'Texto ilegible',
};

const OVERRIDE_FIELD_LABELS: Record<string, string> = {
  documentNumber: 'número de documento',
  issuedAt: 'fecha de emisión',
  expiresAt: 'fecha de vencimiento',
};

export function resolveAiValidation(
  doc: Pick<DriverDocument | VehicleDocument, 'aiValidation' | 'metadata'>,
): DocumentAiValidation | null {
  const candidate = doc.aiValidation ?? doc.metadata?.aiValidation ?? null;
  if (!candidate || typeof candidate !== 'object') return null;
  if (candidate.status === 'skipped') return null;
  return candidate;
}

function normalizeAlnum(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return cleaned.length > 0 ? cleaned : null;
}

function toYmd(value: string | null | undefined): string | null {
  if (!value) return null;
  const isoMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, 'yyyy-MM-dd');
}

function formatDisplayDate(value: string | null | undefined): string | null {
  const ymd = toYmd(value);
  if (!ymd) return null;
  const [year, month, day] = ymd.split('-');
  return `${day}/${month}/${year}`;
}

export function evaluateDocumentAi(
  aiValidation: DocumentAiValidation | null | undefined,
  context: DeclaredContext,
): AiDocumentEvaluation {
  if (!aiValidation) {
    return {
      state: 'none',
      hasAnalysis: false,
      confidencePercent: null,
      alerts: [],
      comparisons: [],
      suggestedRejectionReason: '',
      canQuickApprove: false,
    };
  }

  const confidencePercent =
    typeof aiValidation.confidence === 'number' && Number.isFinite(aiValidation.confidence)
      ? Math.round(aiValidation.confidence * 100)
      : null;

  const alerts: string[] = [];
  const pushAlert = (msg: string) => {
    const trimmed = msg.trim();
    if (trimmed && !alerts.includes(trimmed)) {
      alerts.push(trimmed);
    }
  };

  if (aiValidation.isReadable === false || aiValidation.status === 'unreadable') {
    pushAlert('La IA no pudo leer el documento con claridad.');
  }

  if (aiValidation.matchesExpectedType === false || aiValidation.status === 'wrong_document') {
    pushAlert('La imagen no parece corresponder al tipo de documento esperado.');
  }

  if (aiValidation.status === 'error') {
    pushAlert('El análisis automático devolvió un error y requiere verificación manual.');
  }

  for (const discrepancy of aiValidation.discrepancies ?? []) {
    if (discrepancy?.message) {
      pushAlert(discrepancy.message);
    }
  }

  for (const warning of aiValidation.warnings ?? []) {
    if (typeof warning === 'string') {
      pushAlert(warning);
    }
  }

  for (const override of aiValidation.driverOverrides ?? []) {
    const fieldLabel = OVERRIDE_FIELD_LABELS[override.field] ?? override.field;
    pushAlert(
      `El conductor editó manualmente ${fieldLabel} (IA: ${override.aiValue ?? '—'} → declarado: ${override.driverValue ?? '—'}).`,
    );
  }

  for (const issue of aiValidation.qualityIssues ?? []) {
    pushAlert(QUALITY_ISSUE_LABELS[issue] ?? `Calidad de imagen: ${issue}`);
  }

  const extracted = aiValidation.extractedFields ?? null;
  const rawType = (context.documentType ?? '').toLowerCase();
  const comparisons: AiComparisonRow[] = [];

  // 1. Número de documento (para DNI o Licencia se contrasta contra DNI del perfil)
  const shouldCompareProfileDni = rawType === 'dni' || rawType === 'license_d1' || rawType === 'driver_license';
  const aiDocNumber = extracted?.documentNumber ?? null;
  const declaredDocNumber = shouldCompareProfileDni ? (context.declaredDocumentNumber ?? null) : null;
  if (aiDocNumber || declaredDocNumber) {
    const normAi = normalizeAlnum(aiDocNumber);
    const normDecl = normalizeAlnum(declaredDocNumber);
    let status: AiComparisonRow['status'] = 'info';
    let note: string | undefined;

    if (normAi && normDecl) {
      if (normAi === normDecl) {
        status = 'match';
      } else {
        status = 'mismatch';
        note = 'No coincide con el DNI del perfil';
        pushAlert(
          `El número detectado (${aiDocNumber}) no coincide con el DNI declarado en el perfil (${declaredDocNumber}).`,
        );
      }
    }

    comparisons.push({
      key: 'documentNumber',
      label: shouldCompareProfileDni ? 'N° de documento' : 'N° de póliza / certificado',
      aiValue: aiDocNumber,
      declaredValue: declaredDocNumber,
      status,
      note,
    });
  }

  // 2. Categoría de licencia
  if (rawType === 'license_d1' || rawType === 'driver_license' || extracted?.licenseCategory) {
    const category = extracted?.licenseCategory ?? null;
    const hasD1 = Boolean(category && /\bD1\b/i.test(category));
    const missingD1Discrepancy = (aiValidation.discrepancies ?? []).some(
      (d) => d.code === 'MISSING_CATEGORY_D1',
    );
    const status: AiComparisonRow['status'] =
      missingD1Discrepancy || (rawType === 'license_d1' && category && !hasD1)
        ? 'mismatch'
        : hasD1
          ? 'match'
          : 'info';

    comparisons.push({
      key: 'licenseCategory',
      label: 'Categoría de licencia',
      aiValue: category,
      declaredValue: rawType === 'license_d1' ? 'Requiere D1' : null,
      status,
      note: status === 'mismatch' ? 'Falta categoría profesional D1' : undefined,
    });
  }

  // 3. Patente / Dominio
  const isVehicleDoc =
    rawType === 'insurance_policy' || rawType === 'vehicle_title' || rawType === 'itv';
  const aiPlate = extracted?.plateNumber ?? null;
  const declaredPlate = isVehicleDoc ? (context.declaredPlate ?? null) : null;
  if (aiPlate || declaredPlate) {
    const normAiPlate = normalizeAlnum(aiPlate);
    const normDeclaredPlate = normalizeAlnum(declaredPlate);
    let status: AiComparisonRow['status'] = 'info';
    let note: string | undefined;

    if (normAiPlate && normDeclaredPlate) {
      if (normAiPlate === normDeclaredPlate) {
        status = 'match';
      } else {
        status = 'mismatch';
        note = 'Patente distinta a la del vehículo';
        pushAlert(
          `La patente detectada (${normAiPlate}) no coincide con la del vehículo (${normDeclaredPlate}).`,
        );
      }
    }

    comparisons.push({
      key: 'plateNumber',
      label: 'Patente / Dominio',
      aiValue: aiPlate ? aiPlate.toUpperCase() : null,
      declaredValue: declaredPlate ? declaredPlate.toUpperCase() : null,
      status,
      note,
    });
  }

  // 4. Fecha de emisión
  const aiIssuedYmd = toYmd(extracted?.issuedAt);
  const declaredIssuedYmd = toYmd(context.declaredIssuedAt);
  if (aiIssuedYmd || declaredIssuedYmd) {
    let status: AiComparisonRow['status'] = 'info';
    let note: string | undefined;
    if (aiIssuedYmd && declaredIssuedYmd) {
      if (aiIssuedYmd === declaredIssuedYmd) {
        status = 'match';
      } else {
        status = 'mismatch';
        note = 'Fecha de emisión diferente';
      }
    }
    comparisons.push({
      key: 'issuedAt',
      label: 'Fecha de emisión',
      aiValue: formatDisplayDate(aiIssuedYmd),
      declaredValue: formatDisplayDate(declaredIssuedYmd),
      status,
      note,
    });
  }

  // 5. Fecha de vencimiento (Título de Propiedad Automotor no posee vencimiento — Disp. DNRPA 29/2024)
  const aiExpiresYmd = toYmd(extracted?.expiresAt);
  const declaredExpiresYmd = toYmd(context.declaredExpiresAt);
  if (rawType === 'vehicle_title' && !aiExpiresYmd && !declaredExpiresYmd) {
    comparisons.push({
      key: 'expiresAt',
      label: 'Fecha de vencimiento',
      aiValue: 'Sin vencimiento',
      declaredValue: 'Sin vencimiento (Disp. DNRPA 29/2024)',
      status: 'info',
    });
  } else if (aiExpiresYmd || declaredExpiresYmd) {
    let status: AiComparisonRow['status'] = 'info';
    let note: string | undefined;
    if (aiExpiresYmd && declaredExpiresYmd) {
      if (aiExpiresYmd === declaredExpiresYmd) {
        status = context.isExpired ? 'mismatch' : 'match';
        if (context.isExpired) note = 'Documento vencido';
      } else {
        status = 'mismatch';
        note = 'Fecha de vencimiento diferente';
      }
    } else if (context.isExpired) {
      status = 'mismatch';
      note = 'Documento vencido';
    }
    comparisons.push({
      key: 'expiresAt',
      label: 'Fecha de vencimiento',
      aiValue: formatDisplayDate(aiExpiresYmd),
      declaredValue: formatDisplayDate(declaredExpiresYmd),
      status,
      note,
    });
  }

  const hasMismatch = comparisons.some((row) => row.status === 'mismatch');
  const hasHighConfidence = confidencePercent === null || confidencePercent >= 70;
  const isCleanPreValidated =
    aiValidation.preValidated === true &&
    alerts.length === 0 &&
    !hasMismatch &&
    !context.isExpired &&
    hasHighConfidence;

  const state: AiValidationBadgeState = isCleanPreValidated ? 'pre_validated' : 'needs_review';

  const suggestedRejectionReason =
    alerts.length > 0
      ? `Revisión de documento: ${alerts.slice(0, 2).join(' ')}`
      : '';

  const canQuickApprove =
    isCleanPreValidated && context.docStatus === 'pending' && !context.isExpired;

  return {
    state,
    hasAnalysis: true,
    confidencePercent,
    alerts,
    comparisons,
    suggestedRejectionReason,
    canQuickApprove,
  };
}
