import { z } from 'zod';
import { adminApi } from '../../api/adminApi';

const driverReviewsSchema = z.object({
  data: z.array(z.object({
    id: z.string(),
    rating: z.number().int().min(1).max(5),
    comment: z.string().nullable(),
    tags: z.array(z.string()),
    createdAt: z.string().datetime({ offset: true }),
  })),
  pagination: z.object({
    page: z.number().int().positive(),
    totalPages: z.number().int().nonnegative(),
    totalCount: z.number().int().nonnegative(),
  }),
});

export async function getDriverReviews(driverId: string, page: number, signal?: AbortSignal) {
  const { data } = await adminApi.get(`/admin/applications/${encodeURIComponent(driverId)}/ratings`, {
    params: { page, limit: 10 },
    signal,
  });
  return driverReviewsSchema.parse(data);
}
