import React, { useState } from 'react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Clock,
  Info,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../../core/api/adminApi';
import type { AdminNotification } from '../../../core/notifications/notifications.types';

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

  return (
    <div
      className={`px-4 py-3 border-b border-charcoal/10 dark:border-charcoal last:border-b-0 transition-colors ${
        isSos
          ? 'bg-red-50/90 dark:bg-danger-mineral/70'
          : !isRead
            ? 'bg-champagne-gold/[0.06] dark:bg-champagne-gold/[0.05]'
            : 'hover:bg-charcoal/[0.03] dark:hover:bg-mineral-field/50'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Icono por prioridad */}
        <div
          className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
            isSos
              ? 'bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-400'
              : isCritical
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                : notification.priority === 'P2'
                  ? 'bg-champagne-gold/15 border-champagne-gold/40 text-[#8A6A1E] dark:text-champagne-gold'
                  : 'bg-charcoal/5 dark:bg-mineral-field border-charcoal/15 dark:border-charcoal text-ash-muted dark:text-ash'
          }`}
        >
          {isSos ? (
            <ShieldAlert className="w-4 h-4 animate-pulse" />
          ) : isCritical ? (
            <AlertOctagon className="w-4 h-4" />
          ) : notification.priority === 'P2' ? (
            <AlertTriangle className="w-4 h-4" />
          ) : (
            <Info className="w-4 h-4" />
          )}
        </div>

        {/* Contenido clickeable */}
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => onSelect(notification)}
            className="w-full text-left cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-obsidian dark:text-platinum group-hover:text-champagne-gold transition-colors truncate">
                {notification.title}
              </p>
              {!isRead && (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isSos || isCritical ? 'bg-red-500 animate-pulse' : 'bg-champagne-gold'
                  }`}
                />
              )}
            </div>
            <p className="text-[11.5px] text-obsidian/70 dark:text-ash mt-0.5 leading-snug line-clamp-2">
              {notification.description}
            </p>
          </button>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[10.5px] text-ash-muted dark:text-ash">
              <Clock className="w-3 h-3" />
              {formatRelativeTime(notification.createdAt)}
            </span>

            <div className="flex items-center gap-2">
              {notification.sosEventId && onAcknowledgeSos && (
                <button
                  type="button"
                  onClick={() => onAcknowledgeSos(notification.sosEventId!)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 hover:bg-red-700 text-white text-[10.5px] font-bold transition-colors cursor-pointer"
                >
                  <Check className="w-3 h-3" />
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-mineral-field border border-charcoal/20 dark:border-charcoal hover:border-champagne-gold/60 text-obsidian dark:text-platinum text-[10.5px] font-semibold transition-colors cursor-pointer"
                >
                  <Check className="w-3 h-3 text-champagne-gold" />
                  Resolver
                </button>
              )}
            </div>
          </div>

          {isResolveOpen && (
            <form onSubmit={handleResolveSubmit} className="mt-2.5 space-y-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota de resolución (ej. Se reasignó chofer)..."
                aria-label="Nota de resolución de alerta"
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-mineral-field border border-charcoal/20 dark:border-charcoal text-xs text-obsidian dark:text-platinum placeholder:text-ash-muted focus:outline-none focus:border-champagne-gold"
              />
              {resolveError && (
                <p className="text-[11px] text-red-600 dark:text-red-400">{resolveError}</p>
              )}
              <div className="flex items-center justify-end gap-1.5">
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
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full tb-btn-electrum text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-3 h-3 animate-spin" />}
                  Confirmar
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
