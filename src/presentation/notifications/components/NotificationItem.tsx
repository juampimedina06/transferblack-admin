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
  onResolveSos?: (sosEventId: string, note: string) => Promise<unknown>;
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

/** Paleta distintiva por categoría (soporte modo claro y oscuro). */
const KIND_STYLES: Record<
  NotificationKind,
  { bar: string; badge: string; dot: string; unreadBg: string }
> = {
  sos: {
    bar: 'bg-red-500',
    badge: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40',
    dot: 'bg-red-500',
    unreadBg: 'bg-red-50/90 dark:bg-danger-mineral/75',
  },
  gps: {
    bar: 'bg-orange-500',
    badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/40',
    dot: 'bg-orange-500',
    unreadBg: 'bg-orange-500/[0.06] dark:bg-orange-500/[0.08]',
  },
  scheduled: {
    bar: 'bg-violet-500',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/40',
    dot: 'bg-violet-500',
    unreadBg: 'bg-violet-500/[0.06] dark:bg-violet-500/[0.08]',
  },
  payment: {
    bar: 'bg-amber-500',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
    dot: 'bg-amber-500',
    unreadBg: 'bg-amber-500/[0.06] dark:bg-amber-500/[0.08]',
  },
  refund: {
    bar: 'bg-rose-500',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
    dot: 'bg-rose-500',
    unreadBg: 'bg-rose-500/[0.06] dark:bg-rose-500/[0.08]',
  },
  trip: {
    bar: 'bg-sky-500',
    badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40',
    dot: 'bg-sky-500',
    unreadBg: 'bg-sky-500/[0.06] dark:bg-sky-500/[0.08]',
  },
  payout: {
    bar: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    dot: 'bg-emerald-500',
    unreadBg: 'bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08]',
  },
  driver: {
    bar: 'bg-champagne-gold',
    badge: 'bg-champagne-gold/15 text-[#8A6A1E] dark:text-champagne-gold border-champagne-gold/40',
    dot: 'bg-champagne-gold',
    unreadBg: 'bg-champagne-gold/[0.06] dark:bg-champagne-gold/[0.08]',
  },
};

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  isRead,
  onSelect,
  onResolveAlert,
  onResolveSos,
}) => {
  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const [note, setNote] = useState('');
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSos = notification.priority === 'P0';
  const KindIcon = KIND_ICON[notification.kind] ?? Car;
  const palette = KIND_STYLES[notification.kind] ?? KIND_STYLES.trip;
  const canResolve = Boolean(
    (notification.resolvableAlertId && onResolveAlert) ||
      (notification.sosEventId && onResolveSos),
  );

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!note.trim()) {
      setResolveError('Escribí una nota breve de resolución.');
      return;
    }

    setResolveError(null);
    setIsSubmitting(true);
    try {
      if (notification.sosEventId && onResolveSos) {
        await onResolveSos(notification.sosEventId, note.trim());
      } else if (notification.resolvableAlertId && onResolveAlert) {
        await onResolveAlert(notification.resolvableAlertId, note.trim());
      }
      setIsResolveOpen(false);
      setNote('');
    } catch (err) {
      setResolveError(extractApiErrorMessage(err, 'No se pudo resolver la alerta.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <article
      className={`relative pl-4 pr-4 py-3.5 border-b border-charcoal/10 dark:border-charcoal last:border-b-0 transition-colors ${
        !isRead || isSos
          ? palette.unreadBg
          : 'hover:bg-charcoal/[0.03] dark:hover:bg-mineral-field/45'
      }`}
    >
      {/* Barra lateral de color por categoría */}
      <span
        aria-hidden="true"
        className={`absolute left-0 top-2.5 bottom-2.5 w-[3.5px] rounded-r-full ${palette.bar}`}
      />

      {/* Cabecera contextual: ícono integrado + categoría con color propio + hora */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10.5px] font-bold uppercase tracking-wider ${palette.badge}`}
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
              className={`w-2 h-2 rounded-full ${palette.dot}`}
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
      {canResolve && (
        <div className="mt-2.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setIsResolveOpen((prev) => !prev);
              setResolveError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
              isSos
                ? 'bg-red-600 hover:bg-red-700 text-white font-bold'
                : 'bg-white dark:bg-mineral-field border border-charcoal/20 dark:border-charcoal hover:border-champagne-gold/60 text-obsidian dark:text-platinum'
            }`}
          >
            <Check className={`w-3.5 h-3.5 ${isSos ? 'text-white' : 'text-champagne-gold'}`} />
            {isSos ? 'Resolver SOS' : 'Resolver'}
          </button>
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
