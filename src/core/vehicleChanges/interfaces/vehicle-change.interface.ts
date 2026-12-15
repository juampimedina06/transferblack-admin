import type { DocumentAiValidation } from '../../drivers/interfaces/driver-detail.interface';

export const VEHICLE_CHANGE_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type VehicleChangeRequestStatus = (typeof VEHICLE_CHANGE_STATUSES)[number];

export const VEHICLE_CHANGE_DOCUMENT_TYPES = [
  'vehicle_title',
  'itv_certificate',
  'insurance_policy',
] as const;
export type VehicleChangeDocumentType = (typeof VEHICLE_CHANGE_DOCUMENT_TYPES)[number];

export interface VehicleChangeDriverInfo {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
}

export interface VehicleChangeVehicleSummary {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  seatCount: number;
  vehicleType: string;
  chassisNumber: string | null;
  engineNumber: string | null;
  catalogSlug: string | null;
  imageUrl: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'replaced';
  isActive: boolean;
  rejectionReason: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleChangeDocument {
  id: string;
  documentType: VehicleChangeDocumentType | string;
  filePath: string;
  fileUrl: string | null;
  documentNumber: string | null;
  issuedAt: string | null;
  expiresAt: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  rejectionReason: string | null;
  aiValidation: DocumentAiValidation | null;
}

export interface VehicleChangeAiAlert {
  documentType: string;
  code: string;
  message: string;
}

export interface VehicleChangeRequestItem {
  vehicleId: string;
  status: 'pending' | 'approved' | 'rejected' | 'replaced';
  driver: VehicleChangeDriverInfo;
  currentActiveVehicle: VehicleChangeVehicleSummary | null;
  requestedVehicle: VehicleChangeVehicleSummary;
  documents: VehicleChangeDocument[];
  aiAlerts: VehicleChangeAiAlert[];
}

export interface VehicleChangePagination {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ListVehicleChangeRequestsResponse {
  data: VehicleChangeRequestItem[];
  pagination: VehicleChangePagination;
}

export interface ApproveVehicleChangeResponse {
  vehicle: VehicleChangeVehicleSummary;
  syncedInsurancePolicy: boolean;
}

export interface RejectedVehicleDocumentInput {
  documentId?: string;
  documentType?: VehicleChangeDocumentType;
  reason: string;
}

export interface RejectVehicleChangePayload {
  reason: string;
  rejectedDocuments?: RejectedVehicleDocumentInput[];
}

export interface RejectVehicleChangeResponse {
  vehicle: VehicleChangeVehicleSummary;
}

export const VEHICLE_CHANGE_DOC_LABELS: Record<string, string> = {
  vehicle_title: 'Título / Cédula del Automotor',
  itv_certificate: 'ITV / RTO vigente',
  insurance_policy: 'Póliza de Seguro (Transporte de Pasajeros)',
};

export const VEHICLE_CHANGE_STATUS_META: Record<
  VehicleChangeRequestStatus,
  { label: string; pluralLabel: string; dotClass: string; textClass: string }
> = {
  pending: {
    label: 'Pendiente',
    pluralLabel: 'Pendientes',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  approved: {
    label: 'Aprobado',
    pluralLabel: 'Aprobados',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  rejected: {
    label: 'Rechazado',
    pluralLabel: 'Rechazados',
    dotClass: 'bg-red-500',
    textClass: 'text-red-700 dark:text-red-400',
  },
};
