import React, { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  Sparkles,
  Store,
  Ticket,
} from 'lucide-react';
import type {
  MerchantOption,
  PromotionTargetAudience,
} from '../../../core/promotions/interfaces/promotion.interface';
import {
  buildRulesJsonFromForm,
  summarizePromotionRules,
  type PromotionFormValues,
} from '../schemas/promotionForm.schema';

interface PromotionPassengerPreviewProps {
  values: PromotionFormValues;
  merchant?: MerchantOption;
}

type PreviewMode = 'catalog' | 'detail';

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

const formatMobileAudienceLabel = (audience: PromotionTargetAudience): string => {
  if (audience === 'DRIVER') return 'Exclusivo choferes';
  if (audience === 'BOTH') return 'Pasajeros y choferes';
  return 'Solo pasajeros';
};

export const PromotionPassengerPreview: React.FC<PromotionPassengerPreviewProps> = ({
  values,
  merchant,
}) => {
  const [mode, setMode] = useState<PreviewMode>('catalog');

  const numericDiscount = Number((values.discountValue || '').replace(',', '.'));
  const hasValidDiscount = Number.isFinite(numericDiscount) && numericDiscount > 0;
  const numericMaxCap =
    values.discountType === 'PERCENTAGE' && values.maxDiscountAmount
      ? Number(values.maxDiscountAmount.replace(',', '.'))
      : null;

  const discountBadge = !hasValidDiscount
    ? 'Descuento'
    : values.discountType === 'PERCENTAGE'
      ? `${numericDiscount}% OFF`
      : `${formatArs(numericDiscount)} OFF`;

  const rulesSummary = summarizePromotionRules(buildRulesJsonFromForm(values));
  const validFromDate = values.validFrom ? new Date(values.validFrom) : null;
  const validUntilDate = values.validUntil ? new Date(values.validUntil) : null;

  const validFromShort =
    validFromDate && !Number.isNaN(validFromDate.getTime())
      ? format(validFromDate, 'dd MMM', { locale: es })
      : 'Inicio';
  const validUntilShort =
    validUntilDate && !Number.isNaN(validUntilDate.getTime())
      ? format(validUntilDate, 'dd MMM yyyy', { locale: es })
      : 'A definir';

  const ttlMinutes = Number(values.voucherTtlMinutes || 0);
  const merchantName = merchant?.name || 'Comercio adherido';
  const categoryLabel = merchant?.category || 'Beneficio';
  const targetAudience: PromotionTargetAudience = values.targetAudience ?? 'PASSENGER';
  const isDriverOnly = targetAudience === 'DRIVER';
  const audiencePillLabel = formatMobileAudienceLabel(targetAudience);

  const previewAudienceTitle =
    targetAudience === 'DRIVER'
      ? 'Vista previa · App Conductor'
      : targetAudience === 'BOTH'
        ? 'Vista previa · App Pasajero y Conductor'
        : 'Vista previa · App Pasajero';

  const noRulesMessage =
    targetAudience === 'DRIVER'
      ? 'Disponible para todos los choferes activos. Al canjear recibirán un código único y QR.'
      : targetAudience === 'BOTH'
        ? 'Disponible para pasajeros y choferes activos. Al canjear recibirán un código único y QR.'
        : 'Disponible para todos los pasajeros activos. Al canjear recibirán un código único y QR.';

  const footerCaption =
    targetAudience === 'DRIVER'
      ? 'Así se verá este beneficio en la App Conductor (Diseño Mineral V2.1).'
      : targetAudience === 'BOTH'
        ? 'Así se verá este beneficio en App Pasajero y App Conductor (Diseño Mineral V2.1).'
        : 'Así se verá este beneficio en la App Pasajero (Diseño Mineral V2.1).';

  // Top 1px metallic bevel flare matching MineralSurface in mobile apps
  const topBevelStyle: React.CSSProperties = {
    background: isDriverOnly
      ? 'linear-gradient(90deg, rgba(223,190,106,0) 0%, rgba(223,190,106,0.3) 25%, rgba(223,190,106,0.68) 50%, rgba(223,190,106,0.3) 75%, rgba(223,190,106,0) 100%)'
      : 'linear-gradient(90deg, rgba(241,242,246,0) 0%, rgba(241,242,246,0.08) 25%, rgba(241,242,246,0.18) 50%, rgba(241,242,246,0.08) 75%, rgba(241,242,246,0) 100%)',
  };

  const mineralBenefitBg: React.CSSProperties = {
    background: 'linear-gradient(180deg, #1E1B27 0%, #14121A 60%, #100E15 100%)',
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header + Mode switcher */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-ash truncate">
          {previewAudienceTitle}
        </span>
        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-champagne-gold shrink-0">
          <Sparkles className="w-3 h-3" /> En vivo
        </span>
      </div>

      {/* Mode toggle: Catálogo vs Detalle */}
      <div className="inline-flex p-1 rounded-full bg-gray-100 dark:bg-[#16141C] border border-gray-200 dark:border-[#2E2B38] self-start">
        <button
          type="button"
          onClick={() => setMode('catalog')}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
            mode === 'catalog'
              ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian shadow-sm'
              : 'text-gray-600 dark:text-[#9A96A8] hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Tarjeta catálogo
        </button>
        <button
          type="button"
          onClick={() => setMode('detail')}
          className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
            mode === 'detail'
              ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian shadow-sm'
              : 'text-gray-600 dark:text-[#9A96A8] hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          Vista detalle
        </button>
      </div>

      {/* Simulated Mobile Screen Frame (#0A090C obsidian canvas) */}
      <div className="rounded-[26px] bg-[#0A090C] p-3.5 border border-[#2E2B38] shadow-xl space-y-3">
        {mode === 'catalog' ? (
          /* EXACT REPLICA OF BenefitCard.tsx (MineralSurface tone="benefit") */
          <div
            style={mineralBenefitBg}
            className="relative overflow-hidden rounded-3xl border border-[#2E2B38] p-4"
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={topBevelStyle} />

            <div className="flex items-start justify-between gap-2.5">
              {/* Logo comercio + datos principales */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-14 h-14 rounded-2xl bg-[#1C1924] border border-[#2E2B38] flex items-center justify-center overflow-hidden shrink-0">
                  {merchant?.logoUrl ? (
                    <img
                      src={merchant.logoUrl}
                      alt={merchantName}
                      loading="lazy"
                      width={56}
                      height={56}
                      className="w-14 h-14 object-cover"
                    />
                  ) : (
                    <Store className="w-6 h-6 text-[#DFBE6A]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[#9A96A8] font-semibold text-[10.5px] uppercase tracking-[1.2px] truncate">
                    {categoryLabel}
                  </p>
                  <p className="text-[#F1F2F6] font-bold text-[15px] leading-snug truncate mt-0.5">
                    {merchantName}
                  </p>
                  <p className="text-[#F1F2F6]/85 text-xs mt-1 leading-4 line-clamp-2">
                    {values.title?.trim() || 'Título de la promoción'}
                  </p>
                </div>
              </div>

              {/* Descuento destacado */}
              <div className="px-3 py-1.5 rounded-full bg-[#DFBE6A] text-[#0A090C] font-display font-extrabold text-xs whitespace-nowrap shrink-0 tabular-nums">
                {discountBadge}
              </div>
            </div>

            {/* Footer metadata */}
            <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-[#2E2B38]/60">
              {/* StatusPill electrum / rhodium */}
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] whitespace-nowrap ${
                  isDriverOnly
                    ? 'border-[#F0D58A]/50 bg-gradient-to-b from-[#E6C776] to-[#CFA84D] text-[#0A090C]'
                    : 'border-[#9A96A8]/40 bg-[#16141C] text-[#DFBE6A]'
                }`}
              >
                {audiencePillLabel}
              </span>

              <div className="flex items-center gap-1 text-[11px] text-[#9A96A8] shrink-0">
                <span>Hasta {validUntilShort}</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#DFBE6A]" />
              </div>
            </div>
          </div>
        ) : (
          /* EXACT REPLICA OF BenefitDetailModal.tsx */
          <div className="space-y-3">
            {/* Hero MineralSurface */}
            <div
              style={mineralBenefitBg}
              className="relative overflow-hidden rounded-3xl border border-[#2E2B38] p-4"
            >
              <div
                className="absolute top-0 left-0 right-0 h-px"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(223,190,106,0) 0%, rgba(223,190,106,0.3) 25%, rgba(223,190,106,0.68) 50%, rgba(223,190,106,0.3) 75%, rgba(223,190,106,0) 100%)',
                }}
              />

              <div className="flex items-center gap-3.5 mb-3.5">
                <div className="w-14 h-14 rounded-2xl bg-[#1C1924] border border-[#2E2B38] flex items-center justify-center overflow-hidden shrink-0">
                  {merchant?.logoUrl ? (
                    <img
                      src={merchant.logoUrl}
                      alt={merchantName}
                      loading="lazy"
                      width={56}
                      height={56}
                      className="w-14 h-14 object-cover"
                    />
                  ) : (
                    <Store className="w-6 h-6 text-[#DFBE6A]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[#9A96A8] font-semibold text-[10.5px] uppercase tracking-[1.2px] truncate">
                    {categoryLabel}
                  </p>
                  <p className="text-[#F1F2F6] font-display font-bold text-base truncate mt-0.5">
                    {merchantName}
                  </p>
                  {merchant?.address && (
                    <p className="text-[#9A96A8] text-[11px] flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{merchant.address}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 mb-2.5">
                <span className="px-3.5 py-1 rounded-full bg-[#DFBE6A] text-[#0A090C] font-display font-extrabold text-sm tabular-nums">
                  {discountBadge}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                    isDriverOnly
                      ? 'border-[#F0D58A]/50 bg-gradient-to-b from-[#E6C776] to-[#CFA84D] text-[#0A090C]'
                      : 'border-[#9A96A8]/40 bg-[#16141C] text-[#DFBE6A]'
                  }`}
                >
                  {audiencePillLabel}
                </span>
              </div>

              <h4 className="text-[#F1F2F6] font-bold text-[15px] leading-snug">
                {values.title?.trim() || 'Título de la promoción'}
              </h4>

              {values.description?.trim() && (
                <p className="text-[#F1F2F6]/80 text-xs leading-relaxed mt-1.5">
                  {values.description.trim()}
                </p>
              )}

              {values.discountType === 'PERCENTAGE' &&
                numericMaxCap !== null &&
                Number.isFinite(numericMaxCap) &&
                numericMaxCap > 0 && (
                  <p className="mt-2 text-[11px] font-semibold text-[#DFBE6A]">
                    Tope máximo de descuento: {formatArs(numericMaxCap)}
                  </p>
                )}

              {/* Metallic gold divider */}
              <div
                className="h-px my-3"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(223,190,106,0) 0%, rgba(223,190,106,0.4) 50%, rgba(223,190,106,0) 100%)',
                }}
              />

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#9A96A8]">Vigencia</span>
                <span className="text-[#F1F2F6] font-semibold">
                  {validFromShort} — {validUntilShort}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] mt-1">
                <span className="text-[#9A96A8] inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#DFBE6A]" /> Duración del cupón
                </span>
                <span className="text-[#F1F2F6] font-semibold">{formatTtl(ttlMinutes)}</span>
              </div>
            </div>

            {/* Eligibility Mineral Surface (Emerald or Rules list) */}
            {rulesSummary.length > 0 ? (
              <div className="rounded-2xl border border-[#2E2B38] bg-[#16141C] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#DFBE6A]">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>Condiciones para desbloquear</span>
                </div>
                <ul className="space-y-1">
                  {rulesSummary.map((rule) => (
                    <li
                      key={rule}
                      className="text-[11.5px] text-[#F1F2F6]/85 flex items-start gap-1.5"
                    >
                      <span className="text-[#DFBE6A] font-bold">•</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-950/35 p-3.5 flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-400">Disponible para canjear</p>
                  <p className="text-[11px] text-[#F1F2F6]/80 leading-4 mt-0.5">
                    {noRulesMessage}
                  </p>
                </div>
              </div>
            )}

            {/* Electrum Gold CTA Button */}
            <div className="w-full py-2.5 px-4 rounded-full bg-gradient-to-b from-[#E6C776] to-[#CFA84D] text-[#0A090C] font-display font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm">
              <Ticket className="w-4 h-4" />
              Obtener cupón QR
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] text-gray-500 dark:text-ash leading-relaxed">{footerCaption}</p>
    </div>
  );
};
