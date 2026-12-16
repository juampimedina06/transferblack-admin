export interface DriverListItem {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  email?: string;
  phone?: string;
  approvalStatus:
    | 'pending'
    | 'approved'
    | 'rejected'
    | 'suspended'
    | 'suspended_documents'
    | 'suspended_debt';
  meetingStatus: string;
  walletBalance?: string | null;
  isCashRestricted?: boolean;
  createdAt: string;
  gender?: 'MASCULINO' | 'FEMENINO' | 'OTRO' | null;
  genderVerifiedAt?: string | null;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PaginatedDriversResponse {
  data: DriverListItem[];
  pagination: PaginationMeta;
  pendingCount?: number;
  suspendedDebtCount?: number;
  totalDebtAmount?: string;
}

export interface GetDriversFilters {
  page: number;
  limit: number;
  status?: string;
  search?: string;
  order?: 'asc' | 'desc';
  gender_verification?: 'pending' | 'verified';
}
