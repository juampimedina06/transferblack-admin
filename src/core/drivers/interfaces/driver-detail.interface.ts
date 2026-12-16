export type DocumentAiDiscrepancyCode =
  | 'MISSING_CATEGORY_D1'
  | 'PLATE_MISMATCH'
  | 'DOCUMENT_EXPIRED'
  | 'ITV_NOT_APPROVED'
  | 'CRIMINAL_RECORD_OBSERVATIONS'
  | 'NO_PASSENGER_TRANSPORT_COVERAGE'
  | 'DRIVER_MODIFIED_FIELD'
  | string;

export interface DocumentAiDiscrepancy {
  code: DocumentAiDiscrepancyCode;
  field?: string;
  severity?: 'warning' | 'error' | string;
  message: string;
  expected?: string | null;
  detected?: string | null;
}

export interface DocumentAiDriverOverride {
  field: 'documentNumber' | 'issuedAt' | 'expiresAt' | string;
  aiValue: string | null;
  driverValue: string | null;
}

export interface DocumentAiExtractedSummary {
  documentNumber?: string | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  licenseCategory?: string | null;
  plateNumber?: string | null;
  raw?: Record<string, unknown> | null;
}

export interface DocumentAiValidation {
  status?: string;
  provider?: string;
  model?: string;
  analyzedAt?: string;
  confidence?: number;
  isReadable?: boolean;
  matchesExpectedType?: boolean;
  qualityIssues?: string[];
  userFeedback?: string;
  extractedFields?: DocumentAiExtractedSummary | null;
  warnings?: string[];
  discrepancies?: DocumentAiDiscrepancy[];
  preValidated?: boolean;
  driverOverrides?: DocumentAiDriverOverride[];
}

export interface DriverDocument {
  id: string;
  documentType: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  rejectionReason?: string;
  filePath: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  graceUntil?: string | null;
  aiValidation?: DocumentAiValidation | null;
  metadata?: { aiValidation?: DocumentAiValidation | null } | null;
}

export interface VehicleDocument {
  id: string;
  vehicleId?: string;
  documentType: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  rejectionReason?: string;
  filePath: string;
  issuedAt?: string | null;
  expiresAt?: string | null;
  graceUntil?: string | null;
  aiValidation?: DocumentAiValidation | null;
  metadata?: { aiValidation?: DocumentAiValidation | null } | null;
}

export interface DriverVehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  status: string;
}

export interface DriverMeeting {
  id: string;
  status: 'proposed' | 'confirmed' | 'reschedule_requested' | 'completed' | 'no_show' | 'cancelled';
  scheduledAt: string;
  location: string;
  adminNotes?: string;
}

export interface DriverDetailResponse {
  driverProfile: {
    id: string;
    approvalStatus:
      | 'pending'
      | 'approved'
      | 'rejected'
      | 'suspended'
      | 'suspended_documents'
      | 'suspended_debt';
    availabilityStatus?: string;
    rejectionReason?: string | null;
    approvedAt?: string | null;
    approvedBy?: string | null;
    ratingAverage?: number;
    ratingCount?: number;
    createdAt?: string;
    genderVerifiedAt?: string | null;
    genderVerifiedBy?: string | null;
  };
  personalData: {
    fullName: string;
    avatarUrl?: string | null;
    phoneE164: string;
    birthDate?: string;
    documentType?: string;
    documentNumber: string;
    addressText?: string;
    gender?: 'MASCULINO' | 'FEMENINO' | 'OTRO' | null;
    email?: string; // fallback in case it exists later
  };
  vehicles: DriverVehicle[];
  driverDocuments: DriverDocument[];
  vehicleDocuments: VehicleDocument[];
  latestMeeting?: DriverMeeting | null;
}
