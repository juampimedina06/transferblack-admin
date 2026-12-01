import { z } from 'zod';
import { adminApi } from '../api/adminApi';
import type { OperationalAlertItem } from './notifications.types';

const operationalAlertSchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  severity: z.enum(['warning', 'critical']),
  status: z.enum(['open', 'resolved']),
  trip_id: z.string().nullable().optional().default(null),
  actor_user_id: z.string().nullable().optional().default(null),
  actor_type: z.string().nullable().optional().default(null),
  details: z.record(z.string(), z.unknown()).optional().default({}),
  detected_at: z.string(),
  resolved_at: z.string().nullable().optional().default(null),
});

const operationalAlertListSchema = z.object({
  alerts: z.array(operationalAlertSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    pages: z.number(),
  }),
});

export async function getOpenOperationalAlerts(
  limit = 30,
  signal?: AbortSignal,
): Promise<{ alerts: OperationalAlertItem[]; total: number }> {
  const { data } = await adminApi.get('/admin/alerts', {
    params: { status: 'open', page: 1, limit },
    signal,
  });

  const parsed = operationalAlertListSchema.parse(data.data);
  return {
    alerts: parsed.alerts,
    total: parsed.pagination.total,
  };
}

export async function resolveOperationalAlert(
  alertId: string,
  note: string,
): Promise<OperationalAlertItem> {
  const { data } = await adminApi.patch(`/admin/alerts/${alertId}/resolve`, {
    note: note.trim(),
  });
  return operationalAlertSchema.parse(data.data);
}
