import { adminApi } from '../api/adminApi';

export type DebtBlockPolicy = 'full_pause' | 'cash_only';

export interface AdminFinanceSettings {
  driver_max_debt_amount: string;
  driver_debt_warning_percent: number;
  debt_auto_block_enabled: boolean;
  debt_block_policy: DebtBlockPolicy;
  updated_at: string | null;
}

export interface UpdateAdminFinanceSettingsPayload {
  driver_max_debt_amount?: string;
  driver_debt_warning_percent?: number;
  debt_auto_block_enabled?: boolean;
  debt_block_policy?: DebtBlockPolicy;
}

interface FinanceSettingsEnvelope {
  data: AdminFinanceSettings;
}

export async function getFinanceSettings(): Promise<AdminFinanceSettings> {
  const { data } = await adminApi.get<FinanceSettingsEnvelope>('/admin/settings/finance');
  return data.data;
}

export async function updateFinanceSettings(
  payload: UpdateAdminFinanceSettingsPayload,
): Promise<AdminFinanceSettings> {
  const { data } = await adminApi.patch<FinanceSettingsEnvelope>('/admin/settings/finance', payload);
  return data.data;
}
