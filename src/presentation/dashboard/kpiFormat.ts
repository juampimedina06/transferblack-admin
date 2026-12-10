import type { DashboardStats } from '../../core/dashboard/interfaces/dashboard-stats.interface';

export const MISSING = '—';

const isNum = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

export const formatKpiMoney = (n: number | null | undefined): string =>
  isNum(n)
    ? new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(n)
    : MISSING;

export const formatKpiCount = (n: number | null | undefined): string =>
  isNum(n) ? n.toLocaleString('es-AR') : MISSING;

export const pluralize = (n: number | null | undefined, singular: string, plural: string): string =>
  isNum(n) ? `${n.toLocaleString('es-AR')} ${n === 1 ? singular : plural}` : MISSING;

export interface BreakdownRow {
  label: string;
  sign: '+' | '−';
  value: string;
}

/** Desglose de "Dinero ingresado": los reembolsos llegan positivos y se muestran restando. */
export const buildIngresoBreakdown = (d: DashboardStats['dineroIngresado']): BreakdownRow[] => [
  { label: 'Mercado Pago', sign: '+', value: formatKpiMoney(d?.mercadoPago) },
  { label: 'Reembolsos', sign: '−', value: formatKpiMoney(d?.reembolsos) },
  { label: 'Cobros de deuda de choferes', sign: '+', value: formatKpiMoney(d?.cobrosDeudaChoferes) },
  { label: 'Cargas de empresas', sign: '+', value: formatKpiMoney(d?.cargasEmpresas) },
];
