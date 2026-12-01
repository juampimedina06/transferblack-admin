import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Monitor,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  isAudioUnlocked,
  playNotificationSound,
} from '../../../core/notifications/notificationSound';
import type {
  AdminNotification,
  NotificationFilterTab,
} from '../../../core/notifications/notifications.types';
import { useNotificationsStore } from '../store/useNotificationsStore';
import { NotificationItem } from './NotificationItem';

interface NotificationPopoverProps {
  notifications: AdminNotification[];
  readSet: Set<string>;
  onSelect: (notification: AdminNotification) => void;
  onResolveAlert: (alertId: string, note: string) => Promise<unknown>;
  onClose: () => void;
}

const FILTER_TABS: readonly { id: NotificationFilterTab; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'critical', label: 'Críticas' },
  { id: 'operations', label: 'Operación' },
  { id: 'queues', label: 'Colas' },
];

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  notifications,
  readSet,
  onSelect,
  onResolveAlert,
}) => {
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>('all');
  const [soundTested, setSoundTested] = useState(false);

  const muted = useNotificationsStore((state) => state.muted);
  const desktopEnabled = useNotificationsStore((state) => state.desktopEnabled);
  const toggleMuted = useNotificationsStore((state) => state.toggleMuted);
  const setDesktopEnabled = useNotificationsStore((state) => state.setDesktopEnabled);
  const markAllRead = useNotificationsStore((state) => state.markAllRead);
  const acknowledgeSosAlert = useNotificationsStore((state) => state.acknowledgeSosAlert);

  const filtered = useMemo(() => {
    switch (activeTab) {
      case 'critical':
        return notifications.filter((n) => n.priority === 'P0' || n.priority === 'P1');
      case 'operations':
        return notifications.filter((n) => n.category === 'operations' || n.category === 'sos');
      case 'queues':
        return notifications.filter((n) => n.category === 'queues');
      case 'all':
      default:
        return notifications;
    }
  }, [notifications, activeTab]);

  const handleTestSound = async () => {
    const ok = await playNotificationSound('critical', 0.28);
    if (ok) {
      setSoundTested(true);
      window.setTimeout(() => setSoundTested(false), 1800);
    }
  };

  const handleToggleDesktop = async () => {
    if (desktopEnabled) {
      setDesktopEnabled(false);
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      setDesktopEnabled(true);
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setDesktopEnabled(true);
    }
  };

  const audioNeedsUnlock = !muted && !isAudioUnlocked() && !soundTested;

  return (
    <div
      role="dialog"
      aria-label="Centro de notificaciones operativas"
      className="absolute right-0 top-full mt-2.5 w-[440px] max-w-[calc(100vw-2rem)] rounded-2xl tb-admin-card shadow-2xl z-50 overflow-hidden flex flex-col max-h-[min(600px,calc(100vh-5.5rem))]"
    >
      {/* Cabecera */}
      <div className="px-4 py-3.5 border-b border-charcoal/10 dark:border-charcoal flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-bold text-obsidian dark:text-platinum">
            Notificaciones
          </h2>
          {notifications.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-champagne-gold/15 border border-champagne-gold/35 text-[10.5px] font-bold text-[#8A6A1E] dark:text-champagne-gold">
              {notifications.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleTestSound}
            title="Probar sonido de alerta"
            aria-label="Probar sonido de alerta"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-ash-muted dark:text-ash hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field transition-colors cursor-pointer"
          >
            <Play className="w-3 h-3 text-champagne-gold" />
            <span>{soundTested ? 'OK' : 'Probar'}</span>
          </button>

          <button
            type="button"
            onClick={toggleMuted}
            title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              muted
                ? 'text-red-500 bg-red-500/10'
                : 'text-champagne-gold hover:bg-charcoal/5 dark:hover:bg-mineral-field'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {'Notification' in window && (
            <button
              type="button"
              onClick={handleToggleDesktop}
              title={
                desktopEnabled
                  ? 'Desactivar notificaciones de escritorio'
                  : 'Activar notificaciones de escritorio en segundo plano'
              }
              aria-label="Notificaciones de escritorio"
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                desktopEnabled
                  ? 'text-emerald-500 bg-emerald-500/10'
                  : 'text-ash-muted dark:text-ash hover:bg-charcoal/5 dark:hover:bg-mineral-field'
              }`}
            >
              <Monitor className="w-4 h-4" />
            </button>
          )}

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={() => markAllRead(notifications.map((n) => n.id))}
              title="Marcar todas como leídas"
              aria-label="Marcar todas como leídas"
              className="p-1.5 rounded-lg text-ash-muted dark:text-ash hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field transition-colors cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Aviso sutil si el navegador bloquea autoplay todavía */}
      {audioNeedsUnlock && (
        <div className="px-4 py-2 bg-champagne-gold/10 border-b border-champagne-gold/25 flex items-center justify-between gap-2 text-[11px] text-[#8A6A1E] dark:text-champagne-gold">
          <span>Hacé click en Probar para activar las alertas sonoras.</span>
          <button
            type="button"
            onClick={handleTestSound}
            className="font-bold underline cursor-pointer shrink-0"
          >
            Activar
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="px-4 py-2.5 border-b border-charcoal/10 dark:border-charcoal flex items-center gap-1.5 overflow-x-auto shrink-0">
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'tb-btn-electrum text-obsidian font-bold'
                  : 'text-ash-muted dark:text-ash hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Lista */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-charcoal/5 dark:bg-mineral-field border border-charcoal/10 dark:border-charcoal flex items-center justify-center mx-auto text-ash-muted dark:text-ash">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-obsidian dark:text-platinum">
              Todo al día
            </p>
            <p className="text-[11px] text-ash-muted dark:text-ash">
              No hay notificaciones pendientes en esta vista.
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <NotificationItem
              key={item.id}
              notification={item}
              isRead={readSet.has(item.id) && item.priority !== 'P0'}
              onSelect={onSelect}
              onResolveAlert={onResolveAlert}
              onAcknowledgeSos={acknowledgeSosAlert}
            />
          ))
        )}
      </div>
    </div>
  );
};
