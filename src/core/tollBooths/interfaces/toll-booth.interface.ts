export const TOLL_BOOTH_DIRECTIONS = [
  'both',
  'northbound',
  'southbound',
  'eastbound',
  'westbound',
  'inbound',
  'outbound',
] as const;

export type TollBoothDirection = (typeof TOLL_BOOTH_DIRECTIONS)[number];

export interface TollBooth {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  direction: TollBoothDirection;
  tariff_ars: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTollBoothPayload {
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  direction: TollBoothDirection;
  tariff_ars: string;
  is_active: boolean;
}

export type UpdateTollBoothPayload = Partial<CreateTollBoothPayload>;

export interface ListTollBoothsFilters {
  is_active?: boolean;
}

export const TOLL_BOOTH_DIRECTION_LABELS: Record<TollBoothDirection, string> = {
  both: 'Ambos sentidos',
  northbound: 'Norte',
  southbound: 'Sur',
  eastbound: 'Este',
  westbound: 'Oeste',
  inbound: 'Hacia Córdoba / Centro',
  outbound: 'Salida de Córdoba',
};
