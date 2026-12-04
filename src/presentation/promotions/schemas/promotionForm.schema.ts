import { z } from 'zod';
import type {
  CreatePromotionPayload,
  PromotionDiscountType,
  PromotionItem,
  PromotionRulesJson,
  PromotionTargetAudience,
  UpdatePromotionPayload,
} from '../../../core/promotions/interfaces/promotion.interface';

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const WEEKDAY_OPTIONS = [
  { value: 1, short: 'Lun', full: 'Lunes' },
  { value: 2, short: 'Mar', full: 'Martes' },
  { value: 3, short: 'Mié', full: 'Miércoles' },
  { value: 4, short: 'Jue', full: 'Jueves' },
  { value: 5, short: 'Vie', full: 'Viernes' },
  { value: 6, short: 'Sáb', full: 'Sábado' },
  { value: 0, short: 'Dom', full: 'Domingo' },
] as const;

export const WINDOW_DAY_PRESETS = [15, 30, 60] as const;

export const TTL_PRESETS_MINUTES = [
  { label: '24 horas', minutes: 1440 },
  { label: '7 días', minutes: 10080 },
  { label: '15 días', minutes: 21600 },
  { label: '30 días', minutes: 43200 },
] as const;

const parseOptionalPositiveNumber = (raw?: string): number | null => {
  if (!raw || raw.trim() === '') return null;
  const parsed = Number(raw.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

export const promotionFormSchema = z
  .object({
    merchantId: z.string().uuid('Seleccioná un comercio válido'),
    title: z
      .string()
      .trim()
      .min(2, 'El título debe tener al menos 2 caracteres')
      .max(160, 'El título no puede superar los 160 caracteres'),
    description: z.string().trim().max(2000, 'Máximo 2000 caracteres').optional().default(''),
    discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
    targetAudience: z.enum(['PASSENGER', 'DRIVER', 'BOTH']).default('PASSENGER'),
    discountValue: z
      .string()
      .trim()
      .min(1, 'Ingresá el valor del descuento'),
    maxDiscountAmount: z.string().trim().optional().default(''),
    validFrom: z.string().min(1, 'Indicá la fecha y hora de inicio'),
    validUntil: z.string().min(1, 'Indicá la fecha y hora de fin'),
    voucherTtlMinutes: z
      .string()
      .trim()
      .min(1, 'Indicá la vigencia del voucher en minutos'),
    maxTotalEmissions: z.string().trim().optional().default(''),
    maxPerUser: z.string().trim().optional().default(''),
    terms: z.string().trim().max(2000, 'Máximo 2000 caracteres').optional().default(''),
    isActive: z.boolean().default(true),

    // Constructor simple de reglas de activacion (rulesJson)
    requireRecentTrips: z.boolean().default(false),
    recentTripsCount: z.string().trim().optional().default('3'),
    recentTripsWindowDays: z.string().trim().optional().default('30'),
    firstTripOnly: z.boolean().default(false),
    requireMinFare: z.boolean().default(false),
    minFareAmount: z.string().trim().optional().default(''),
    restrictDaysOfWeek: z.boolean().default(false),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
    restrictTimeWindow: z.boolean().default(false),
    timeStart: z.string().trim().optional().default('08:00'),
    timeEnd: z.string().trim().optional().default('22:00'),
  })
  .superRefine((data, ctx) => {
    const discountVal = Number(data.discountValue.replace(',', '.'));
    if (!Number.isFinite(discountVal)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountValue'],
        message: 'Ingresá un valor numérico válido',
      });
    } else if (data.discountType === 'PERCENTAGE') {
      if (discountVal < 1 || discountVal > 100) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discountValue'],
          message: 'El porcentaje debe estar entre 1 y 100',
        });
      }
      const maxCap = parseOptionalPositiveNumber(data.maxDiscountAmount);
      if (maxCap !== null && (!Number.isFinite(maxCap) || maxCap <= 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['maxDiscountAmount'],
          message: 'El tope máximo debe ser un importe mayor a 0',
        });
      }
    } else if (data.discountType === 'FIXED_AMOUNT') {
      if (discountVal <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['discountValue'],
          message: 'El monto fijo debe ser mayor a 0',
        });
      }
    }

    const fromDate = new Date(data.validFrom);
    const untilDate = new Date(data.validUntil);
    if (Number.isNaN(fromDate.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validFrom'],
        message: 'Fecha de inicio inválida',
      });
    }
    if (Number.isNaN(untilDate.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validUntil'],
        message: 'Fecha de fin inválida',
      });
    }
    if (
      !Number.isNaN(fromDate.getTime()) &&
      !Number.isNaN(untilDate.getTime()) &&
      untilDate.getTime() <= fromDate.getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['validUntil'],
        message: 'La fecha de fin debe ser posterior a la de inicio',
      });
    }

    const ttl = Number(data.voucherTtlMinutes);
    if (!Number.isInteger(ttl) || ttl < 1 || ttl > 525600) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['voucherTtlMinutes'],
        message: 'Debe ser un número entero entre 1 y 525.600 minutos',
      });
    }

    const maxTotal = parseOptionalPositiveNumber(data.maxTotalEmissions);
    if (maxTotal !== null && (!Number.isInteger(maxTotal) || maxTotal <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxTotalEmissions'],
        message: 'Debe ser un entero mayor a 0',
      });
    }

    const maxPerUser = parseOptionalPositiveNumber(data.maxPerUser);
    if (maxPerUser !== null && (!Number.isInteger(maxPerUser) || maxPerUser <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPerUser'],
        message: 'Debe ser un entero mayor a 0',
      });
    }

    if (
      maxTotal !== null &&
      maxPerUser !== null &&
      Number.isInteger(maxTotal) &&
      Number.isInteger(maxPerUser) &&
      maxPerUser > maxTotal
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPerUser'],
        message: 'No puede superar el límite total de emisiones',
      });
    }

    if (data.requireRecentTrips) {
      const tripsCount = Number(data.recentTripsCount);
      const windowDays = Number(data.recentTripsWindowDays);
      if (!Number.isInteger(tripsCount) || tripsCount < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['recentTripsCount'],
          message: 'Ingresá al menos 1 viaje',
        });
      }
      if (!Number.isInteger(windowDays) || windowDays < 1 || windowDays > 365) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['recentTripsWindowDays'],
          message: 'La ventana debe estar entre 1 y 365 días',
        });
      }
    }

    if (data.requireMinFare) {
      const minFare = parseOptionalPositiveNumber(data.minFareAmount);
      if (minFare === null || !Number.isFinite(minFare) || minFare <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['minFareAmount'],
          message: 'Ingresá un monto mínimo mayor a 0',
        });
      }
    }

    if (data.restrictDaysOfWeek && data.daysOfWeek.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['daysOfWeek'],
        message: 'Seleccioná al menos un día de la semana',
      });
    }

    if (data.restrictTimeWindow) {
      if (!data.timeStart || !HHMM_REGEX.test(data.timeStart)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['timeStart'],
          message: 'Formato horario HH:mm',
        });
      }
      if (!data.timeEnd || !HHMM_REGEX.test(data.timeEnd)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['timeEnd'],
          message: 'Formato horario HH:mm',
        });
      }
      if (
        data.timeStart &&
        data.timeEnd &&
        HHMM_REGEX.test(data.timeStart) &&
        HHMM_REGEX.test(data.timeEnd) &&
        data.timeEnd <= data.timeStart
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['timeEnd'],
          message: 'La hora de fin debe ser posterior a la de inicio',
        });
      }
    }
  });

export type PromotionFormValues = z.input<typeof promotionFormSchema>;

const toLocalDatetimeInput = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function getDefaultPromotionFormValues(defaultMerchantId = ''): PromotionFormValues {
  const now = new Date();
  now.setSeconds(0, 0);
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return {
    merchantId: defaultMerchantId,
    title: '',
    description: '',
    discountType: 'PERCENTAGE',
    targetAudience: 'PASSENGER',
    discountValue: '20',
    maxDiscountAmount: '5000',
    validFrom: toLocalDatetimeInput(now),
    validUntil: toLocalDatetimeInput(in30Days),
    voucherTtlMinutes: '10080',
    maxTotalEmissions: '',
    maxPerUser: '1',
    terms: '',
    isActive: true,
    requireRecentTrips: false,
    recentTripsCount: '3',
    recentTripsWindowDays: '30',
    firstTripOnly: false,
    requireMinFare: false,
    minFareAmount: '',
    restrictDaysOfWeek: false,
    daysOfWeek: [1, 2, 3, 4, 5],
    restrictTimeWindow: false,
    timeStart: '08:00',
    timeEnd: '22:00',
  };
}

export function promotionToFormValues(promo: PromotionItem): PromotionFormValues {
  const rules = promo.rulesJson ?? {};

  let requireRecentTrips = false;
  let recentTripsCount = '3';
  let recentTripsWindowDays = '30';

  if (rules.minActivitiesInWindow && rules.minActivitiesInWindow.count > 0) {
    requireRecentTrips = true;
    recentTripsCount = String(rules.minActivitiesInWindow.count);
    recentTripsWindowDays = String(rules.minActivitiesInWindow.windowDays);
  } else if (typeof rules.minTripsLast15Days === 'number' && rules.minTripsLast15Days > 0) {
    requireRecentTrips = true;
    recentTripsCount = String(rules.minTripsLast15Days);
    recentTripsWindowDays = '15';
  } else if (typeof rules.minTripsLast30Days === 'number' && rules.minTripsLast30Days > 0) {
    requireRecentTrips = true;
    recentTripsCount = String(rules.minTripsLast30Days);
    recentTripsWindowDays = '30';
  } else if (typeof rules.minTripsCompleted === 'number' && rules.minTripsCompleted > 0) {
    requireRecentTrips = true;
    recentTripsCount = String(rules.minTripsCompleted);
    recentTripsWindowDays = String(rules.activityWindowDays ?? 30);
  }

  return {
    merchantId: promo.merchantId,
    title: promo.title,
    description: promo.description ?? '',
    discountType: promo.discountType as PromotionDiscountType,
    targetAudience: (promo.targetAudience ?? 'PASSENGER') as PromotionTargetAudience,
    discountValue: String(Number(promo.discountValue)),
    maxDiscountAmount:
      promo.discountType === 'PERCENTAGE' && promo.maxDiscountAmount
        ? String(Number(promo.maxDiscountAmount))
        : '',
    validFrom: toLocalDatetimeInput(new Date(promo.validFrom)),
    validUntil: toLocalDatetimeInput(new Date(promo.validUntil)),
    voucherTtlMinutes: String(promo.voucherTtlMinutes ?? 10080),
    maxTotalEmissions: promo.maxTotalEmissions !== null ? String(promo.maxTotalEmissions) : '',
    maxPerUser: promo.maxPerUser !== null ? String(promo.maxPerUser) : '',
    terms: promo.terms ?? '',
    isActive: promo.isActive,
    requireRecentTrips,
    recentTripsCount,
    recentTripsWindowDays,
    firstTripOnly: Boolean(rules.firstTripOnly),
    requireMinFare: typeof rules.minFareAmount === 'number' && rules.minFareAmount > 0,
    minFareAmount:
      typeof rules.minFareAmount === 'number' && rules.minFareAmount > 0
        ? String(rules.minFareAmount)
        : '',
    restrictDaysOfWeek: Array.isArray(rules.daysOfWeek) && rules.daysOfWeek.length > 0,
    daysOfWeek:
      Array.isArray(rules.daysOfWeek) && rules.daysOfWeek.length > 0
        ? rules.daysOfWeek
        : [1, 2, 3, 4, 5],
    restrictTimeWindow: Boolean(rules.timeWindow?.start && rules.timeWindow?.end),
    timeStart: rules.timeWindow?.start ?? '08:00',
    timeEnd: rules.timeWindow?.end ?? '22:00',
  };
}

export function buildRulesJsonFromForm(values: PromotionFormValues): PromotionRulesJson | null {
  const rules: PromotionRulesJson = {};

  if (values.requireRecentTrips) {
    const count = Number(values.recentTripsCount);
    const windowDays = Number(values.recentTripsWindowDays);
    if (Number.isInteger(count) && count >= 1 && Number.isInteger(windowDays) && windowDays >= 1) {
      if (windowDays === 15) {
        rules.minTripsLast15Days = count;
      } else if (windowDays === 30) {
        rules.minTripsLast30Days = count;
      } else {
        rules.minActivitiesInWindow = { count, windowDays };
      }
    }
  }

  if (values.firstTripOnly) {
    rules.firstTripOnly = true;
  }

  if (values.requireMinFare) {
    const minFare = parseOptionalPositiveNumber(values.minFareAmount);
    if (minFare !== null && Number.isFinite(minFare) && minFare > 0) {
      rules.minFareAmount = minFare;
    }
  }

  if (values.restrictDaysOfWeek && values.daysOfWeek && values.daysOfWeek.length > 0) {
    rules.daysOfWeek = [...values.daysOfWeek];
  }

  if (values.restrictTimeWindow && values.timeStart && values.timeEnd) {
    rules.timeWindow = { start: values.timeStart, end: values.timeEnd };
  }

  return Object.keys(rules).length > 0 ? rules : null;
}

export function formValuesToCreatePayload(values: PromotionFormValues): CreatePromotionPayload {
  const maxDiscount =
    values.discountType === 'PERCENTAGE'
      ? parseOptionalPositiveNumber(values.maxDiscountAmount)
      : null;

  return {
    merchantId: values.merchantId,
    title: values.title.trim(),
    description: values.description?.trim() ? values.description.trim() : null,
    discountType: values.discountType,
    targetAudience: values.targetAudience ?? 'PASSENGER',
    discountValue: Number(values.discountValue.replace(',', '.')),
    maxDiscountAmount: maxDiscount,
    validFrom: new Date(values.validFrom).toISOString(),
    validUntil: new Date(values.validUntil).toISOString(),
    voucherTtlMinutes: Number(values.voucherTtlMinutes),
    maxTotalEmissions: parseOptionalPositiveNumber(values.maxTotalEmissions),
    maxPerUser: parseOptionalPositiveNumber(values.maxPerUser),
    rulesJson: buildRulesJsonFromForm(values),
    isActive: values.isActive ?? true,
    terms: values.terms?.trim() ? values.terms.trim() : null,
  };
}

export function formValuesToUpdatePayload(values: PromotionFormValues): UpdatePromotionPayload {
  const { merchantId: _omit, ...rest } = formValuesToCreatePayload(values);
  void _omit;
  return rest;
}

export function summarizePromotionRules(rules?: PromotionRulesJson | null): string[] {
  if (!rules) return [];
  const badges: string[] = [];

  if (rules.minActivitiesInWindow && rules.minActivitiesInWindow.count > 0) {
    const { count, windowDays } = rules.minActivitiesInWindow;
    badges.push(
      `Mín. ${count} ${count === 1 ? 'viaje' : 'viajes'} en los últimos ${windowDays} días`,
    );
  } else if (typeof rules.minTripsLast15Days === 'number' && rules.minTripsLast15Days > 0) {
    const count = rules.minTripsLast15Days;
    badges.push(`Mín. ${count} ${count === 1 ? 'viaje' : 'viajes'} en los últimos 15 días`);
  } else if (typeof rules.minTripsLast30Days === 'number' && rules.minTripsLast30Days > 0) {
    const count = rules.minTripsLast30Days;
    badges.push(`Mín. ${count} ${count === 1 ? 'viaje' : 'viajes'} en los últimos 30 días`);
  } else if (typeof rules.minTripsCompleted === 'number' && rules.minTripsCompleted > 0) {
    const count = rules.minTripsCompleted;
    const windowPart = rules.activityWindowDays
      ? ` en los últimos ${rules.activityWindowDays} días`
      : '';
    badges.push(`Mín. ${count} ${count === 1 ? 'viaje' : 'viajes'}${windowPart}`);
  }

  if (rules.firstTripOnly) {
    badges.push('Solo primer viaje');
  }

  if (typeof rules.minFareAmount === 'number' && rules.minFareAmount > 0) {
    const formatted = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(rules.minFareAmount);
    badges.push(`Tarifa mín. ${formatted}`);
  }

  if (Array.isArray(rules.daysOfWeek) && rules.daysOfWeek.length > 0 && rules.daysOfWeek.length < 7) {
    const labels = WEEKDAY_OPTIONS.filter((d) => rules.daysOfWeek!.includes(d.value)).map(
      (d) => d.short,
    );
    if (labels.length > 0) {
      badges.push(labels.join(', '));
    }
  }

  if (rules.timeWindow?.start && rules.timeWindow?.end) {
    badges.push(`${rules.timeWindow.start} a ${rules.timeWindow.end} hs`);
  }

  return badges;
}
