export interface GenderReportItem {
  id: string;
  trip_id: string;
  driver: { id: string; full_name: string };
  passenger: { id: string; full_name: string; gender_mismatch_report_count: number } | null;
  notes: string | null;
  created_at: string;
}

export interface GenderReportsPagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface GenderReportsResponse {
  reports: GenderReportItem[];
  pagination: GenderReportsPagination;
}

export interface GetGenderReportsFilters {
  page: number;
  limit: number;
  passenger_id?: string;
}
