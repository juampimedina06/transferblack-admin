import { z } from 'zod';
import { adminApi } from '../api/adminApi';
import type { AdminSosEvent } from './notifications.types';

const sosEventItemSchema = z.object({
  id: z.string(),
  driverId: z.string().nullable(),
  tripId: z.string().nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  accuracyMeters: z.number().nullable().optional().default(null),
  receivedAt: z.string(),
  status: z.string(),
  raisedBy: z.enum(['driver', 'passenger']).optional().default('driver'),
  resolvedAt: z.string().nullable().optional().default(null),
  resolutionNote: z.string().nullable().optional().default(null),
  driver: z
    .object({
      firstName: z.string().nullable(),
      lastName: z.string().nullable(),
      phone: z.string().nullable(),
    })
    .nullable()
    .optional()
    .default(null),
});

const listSosEventsResponseSchema = z.object({
  data: z.array(sosEventItemSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    pages: z.number(),
  }),
});

export async function getOpenSosEvents(
  limit = 20,
  signal?: AbortSignal,
): Promise<AdminSosEvent[]> {
  const { data } = await adminApi.get('/admin/sos-events', {
    params: { status: 'open', page: 1, limit },
    signal,
  });
  const parsed = listSosEventsResponseSchema.parse(data);
  return parsed.data;
}

export async function resolveSosEvent(
  sosEventId: string,
  note: string,
): Promise<{ id: string; status: string; resolvedAt: string }> {
  const { data } = await adminApi.patch(`/admin/sos-events/${sosEventId}/resolve`, {
    note: note.trim(),
  });
  return data.data;
}
