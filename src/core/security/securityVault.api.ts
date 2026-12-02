import { z } from 'zod';
import { adminApi } from '../api/adminApi';

const unlockPayloadSchema = z.object({
  elevation_token: z.string().min(1),
  expires_at: z.string(),
  ttl_seconds: z.number().optional(),
});

export interface VaultUnlockResult {
  elevationToken: string;
  expiresAt: string;
  ttlSeconds?: number;
}

export async function unlockAdminVault(password: string): Promise<VaultUnlockResult> {
  const { data } = await adminApi.post('/admin/security/unlock', { password });
  const raw = data?.data ?? data;
  const parsed = unlockPayloadSchema.parse(raw);

  return {
    elevationToken: parsed.elevation_token,
    expiresAt: parsed.expires_at,
    ttlSeconds: parsed.ttl_seconds,
  };
}
