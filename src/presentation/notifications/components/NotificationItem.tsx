import React, { useState } from 'react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  CalendarClock,
  Car,
  Check,
  CreditCard,
  Loader2,
  MapPinOff,
  ShieldAlert,
  Undo2,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../../core/api/adminApi';
import type {
  AdminNotification,
  NotificationKind,
} from '../../../core/notifications/notifications.types';

interface NotificationItemProps {
  notification: AdminNotification;
  isRead: boolean;
  onSelect: (notification: AdminNotification) => void;
  onResolveAlert?: (alertId: string, note: string) => Promise<unknown>;
  onAcknowledgeSos?: (sosEventId: string) => void;
}

function formatRelativeTime(isoDate: string): string {
  try {
    return formatDistanceToNow(parseISO(isoDate), { addSuffix: true, locale: es });
  } catch {
    return 'recién';
  }
}

const KIND_ICON: Record<NotificationKind, React.ElementType> = {
  sos: ShieldAlert,
  gps: MapPinOff,
  scheduled: CalendarClock,
  payment: CreditCard,
  refund: Undo2,
  trip: Car,
  payout: Wallet,
  driver: UserPlus,
};

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  isRead,
  onSelect,
  onResolveAlert,
  onAcknowledgeSos,
}) => {
  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const [note, setNote] = useState('');
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSos = notification.priority === 'P0';
  const isCritical = notification.priority === 'P1';
  const KindIcon = KIND_ICON[notification.kind] ?? Car;

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!notification.resolvableAlertId || !onResolveAlert) return;
    if (!note.trim()) {
      setResolveError('Escribí una nota breve de resolución.');
      return;
    }

    setResolveError(null);
    setIsSubmitting(true);
    try {
      await onResolveAlert(notification.resolvableAlertId, note.trim());
      setIsResolveOpen(false);
      setNote('');
    } catch (err) {
      setResolveError(extractApiErrorMessage(err, 'No se pudo resolver la alerta.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const leftBarColor = isSos
    ? 'bg-red-500'
    : isCritical
      ? 'bg-amber-400'
      : notification.priority === 'P2'
        ? 'bg-champagne-gold'
        : 'bg-ash/40';

  const badgeStyles = isSos
    ? 'bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/35'
    : isCritical
      ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
      : notification.priority === 'P2'
        ? 'bg-champagne-gold/15 text-[#8A6A1E] dark:text-champagne-gold border-champagne-gold/35'
        : 'bg-charcoal/5 dark:bg-mineral-field text-ash-muted dark:text-ash border-charcoal/15 dark:border-charcoal';

  return (
    <article
      className={`relative pl-4 pr-4 py-3.5 border-b border-charcoal/10 dark:border-charcoal last:border-b-0 transition-colors ${
        isSos
          ? 'bg-red-50/90 dark:bg-danger-mineral/70'
          : !isRead
            ? 'bg-champagne-gold/[0.05] dark:bg-white/[0.025]'
            : 'hover:bg-charcoal/[0.03] dark:hover:bg-mineral-field/45'
      }`}
    >
      {/* Barra lateral de severidad integrada al bloque */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full ${leftBarColor}`}
      />

      {/* Cabecera contextual: ícono integrado + categoría + hora */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10.5px] font-bold uppercase tracking-wider ${badgeStyles}`}
        >
          <KindIcon className={`w-3.5 h-3.5 shrink-0 ${isSos ? 'animate-pulse' : ''}`} />
          <span>{notification.badgeLabel}</span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-ash-muted dark:text-ash">
            {formatRelativeTime(notification.createdAt)}
          </span>
          {!isRead && (
            <span
              aria-label="No leída"
              className={`w-2 h-2 rounded-full ${
                isSos || isCritical ? 'bg-red-500' : 'bg-champagne-gold'
              }`}
            />
          )}
        </div>
      </div>

      {/* Cuerpo legible (título completo sin cortar + descripción) */}
      <button
        type="button"
        onClick={() => onSelect(notification)}
        className="w-full text-left cursor-pointer group"
      >
        <h3 className="text-[13px] font-bold text-obsidian dark:text-platinum group-hover:text-champagne-gold transition-colors leading-snug">
          {notification.title}
        </h3>
        <p className="text-xs text-obsidian/70 dark:text-ash mt-1 leading-relaxed">
          {notification.description}
        </p>
      </button>

      {/* Acciones */}
      {(notification.sosEventId || notification.resolvableAlertId) && (
        <div className="mt-2.5 flex items-center justify-end gap-2">
          {notification.sosEventId && onAcknowledgeSos && (
            <button
              type="button"
              onClick={() => onAcknowledgeSos(notification.sosEventId!)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Reconocer SOS
            </button>
          )}

          {notification.resolvableAlertId && onResolveAlert && (
            <button
              type="button"
              onClick={() => {
                setIsResolveOpen((prev) => !prev);
                setResolveError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-mineral-field border border-charcoal/20 dark:border-charcoal hover:border-champagne-gold/60 text-obsidian dark:text-platinum text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-champagne-gold" />
              Resolver
            </button>
          )}
        </div>
      )}

      {isResolveOpen && (
        <form onSubmit={handleResolveSubmit} className="mt-2.5 space-y-2 pt-2 border-t border-charcoal/10 dark:border-charcoal">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nota de resolución (ej. Se reasignó chofer)..."
            aria-label="Nota de resolución de alerta"
            className="w-full px-3 py-2 rounded-lg bg-white dark:bg-mineral-field border border-charcoal/20 dark:border-charcoal text-xs text-obsidian dark:text-platinum placeholder:text-ash-muted focus:outline-none focus:border-champagne-gold"
          />
          {resolveError && (
            <p className="text-[11px] text-red-600 dark:text-red-400">{resolveError}</p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsResolveOpen(false)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-ash-muted hover:text-obsidian dark:hover:text-platinum cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg tb-btn-electrum text-[11px] font-bold disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-3 h-3 animate-spin" />}
              Confirmar
            </button>
          </div>
        </form>
      )}
    </article>
  );
};
