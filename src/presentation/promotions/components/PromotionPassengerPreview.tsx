import React from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Clock, Lock, Sparkles, Store, Ticket } from 'lucide-react';
import type {
  MerchantOption,
  PromotionTargetAudience,
} from '../../../core/promotions/interfaces/promotion.interface';
import {
  buildRulesJsonFromForm,
  summarizePromotionRules,
  type PromotionFormValues,
} from '../schemas/promotionForm.schema';
import { PromotionAudienceBadge } from './PromotionAudienceBadge';

interface PromotionPassengerPreviewProps {
  values: PromotionFormValues;
  merchant?: MerchantOption;
}

const formatArs = (value: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);

const formatTtl = (minutes: number): string => {
  if (!Number.isFinite(minutes) || minutes <= 0) return '-';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) {
    const hours = Math.round(minutes / 60);
    return `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
  }
  const days = Math.round(minutes / 1440);
  return `${days} ${days === 1 ? 'día' : 'días'}`;
};

export const PromotionPassengerPreview: React.FC<PromotionPassengerPreviewProps> = ({
  values,
  merchant,
}) => {
  const numericDiscount = Number((values.discountValue || '').replace(',', '.'));
  const hasValidDiscount = Number.isFinite(numericDiscount) && numericDiscount > 0;
  const numericMaxCap =
    values.discountType === 'PERCENTAGE' && values.maxDiscountAmount
      ? Number(values.maxDiscountAmount.replace(',', '.'))
      : null;

  const discountHeadline = !hasValidDiscount
    ? 'Descuento'
    : values.discountType === 'PERCENTAGE'
      ? `${numericDiscount}% OFF`
      : `${formatArs(numericDiscount)} OFF`;

  const rulesSummary = summarizePromotionRules(buildRulesJsonFromForm(values));
  const validUntilDate = values.validUntil ? new Date(values.validUntil) : null;
  const validUntilLabel =
    validUntilDate && !Number.isNaN(validUntilDate.getTime())
      ? format(validUntilDate, "dd 'de' MMM, yyyy", { locale: es })
      : 'Fecha a definir';

  const ttlMinutes = Number(values.voucherTtlMinutes || 0);
  const merchantName = merchant?.name || 'Comercio adherido';
  const merchantInitials = merchantName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const targetAudience: PromotionTargetAudience = values.targetAudience ?? 'PASSENGER';
  const previewAudienceTitle =
    targetAudience === 'DRIVER'
      ? 'Vista previa · App Conductor'
      : targetAudience === 'BOTH'
        ? 'Vista previa · Pasajero y Conductor'
        : 'Vista previa · App Pasajero';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-ash">
          {previewAudienceTitle}
        </span>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-champagne-gold">
          <Sparkles className="w-3 h-3" /> En tiempo real
        </span>
      </div>

      {/* Simulated Mobile Benefit Card */}
      <div className="rounded-3xl bg-obsidian text-white border border-champagne-gold/30 shadow-2xl overflow-hidden">
        {/* Top Merchant Header */}
        <div className="px-5 pt-5 pb-4 bg-gradient-to-br from-champagne-gold/18 via-obsidian to-obsidian border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {merchant?.logoUrl ? (
                <img
                  src={merchant.logoUrl}
                  alt={merchantName}
                  loading="lazy"
                  width={44}
                  height={44}
                  className="w-11 h-11 rounded-xl object-cover border border-white/15 bg-white shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-champagne-gold/15 border border-champagne-gold/40 text-champagne-gold font-bold text-sm flex items-center justify-center shrink-0">
                  {merchant ? merchantInitials : <Store className="w-5 h-5" />}
                </div>
              )}

              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{merchantName}</p>
                <p className="text-[11px] text-gray-400 truncate">
                  {merchant?.category || 'Beneficio exclusivo Transfer Black'}
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-champagne-gold text-obsidian text-xs font-extrabold whitespace-nowrap shrink-0 shadow">
              {discountHeadline}
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
            <PromotionAudienceBadge audience={targetAudience} />
            {values.discountType === 'PERCENTAGE' &&
              numericMaxCap !== null &&
              Number.isFinite(numericMaxCap) &&
              numericMaxCap > 0 && (
                <p className="text-[11px] font-medium text-champagne-gold">
                  Tope máx.: {formatArs(numericMaxCap)}
                </p>
              )}
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <h4 className="text-base font-bold text-white leading-snug">
              {values.title.trim() || 'Título de la promoción'}
            </h4>
            <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">
              {values.description?.trim() ||
                'Describí el beneficio para que el pasajero entienda al instante cómo aprovecharlo en el comercio.'}
            </p>
          </div>

          {/* Activation Rules */}
          {rulesSummary.length > 0 ? (
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-champagne-gold flex items-center gap-1.5">
                <Lock className="w-3 h-3" /> Requisitos para desbloquear
              </p>
              <div className="flex flex-wrap gap-1.5">
                {rulesSummary.map((rule) => (
                  <span
                    key={rule}
                    className="px-2 py-0.5 rounded-md bg-champagne-gold/15 border border-champagne-gold/30 text-[10.5px] font-semibold text-white"
                  >
                    {rule}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-[11px] font-medium text-emerald-300">
              Disponible para todos los pasajeros activos (sin requisitos de viajes previos).
            </div>
          )}

          {/* Meta Info */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10 text-[11px] text-gray-300">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
              <span className="truncate">Hasta {validUntilLabel}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-champagne-gold shrink-0" />
              <span className="truncate">Voucher: {formatTtl(ttlMinutes)}</span>
            </div>
          </div>

          {/* CTA Mock */}
          <div className="pt-1">
            <div className="w-full py-2.5 rounded-full bg-champagne-gold text-obsidian text-xs font-extrabold flex items-center justify-center gap-1.5">
              <Ticket className="w-3.5 h-3.5" />
              <span>Obtener voucher QR</span>
            </div>
          </div>

          {values.terms?.trim() && (
            <p className="text-[10px] text-gray-400 leading-relaxed border-t border-white/10 pt-2.5">
              {values.terms.trim()}
            </p>
          )}
        </div>
      </div>

      <p className="text-[11px] text-gray-500 dark:text-ash leading-relaxed">
        Así se mostrará el beneficio en el catálogo móvil del pasajero antes de emitir el voucher QR.
      </p>
    </div>
  );
};
