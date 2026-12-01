import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, VolumeX } from 'lucide-react';
import type { AdminNotification } from '../../../core/notifications/notifications.types';
import { useAdminNotifications } from '../hooks/useAdminNotifications';
import { useNotificationsStore } from '../store/useNotificationsStore';
import { NotificationPopover } from './NotificationPopover';

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    hasCriticalUnread,
    readSet,
    resolveAlert,
    resolveSos,
  } = useAdminNotifications();

  const muted = useNotificationsStore((state) => state.muted);
  const markRead = useNotificationsStore((state) => state.markRead);
  const lastNewNotificationAt = useNotificationsStore((state) => state.lastNewNotificationAt);
  const [isRinging, setIsRinging] = useState(false);

  // Pulso visual breve cuando entra una notificación nueva
  useEffect(() => {
    if (!lastNewNotificationAt) return;
    setIsRinging(true);
    const timer = window.setTimeout(() => setIsRinging(false), 1400);
    return () => window.clearTimeout(timer);
  }, [lastNewNotificationAt]);

  // Cierre al hacer click afuera o presionar Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (notification: AdminNotification) => {
    markRead(notification.id);
    setIsOpen(false);
    navigate(notification.route);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={
          unreadCount > 0
            ? `Notificaciones: ${unreadCount} sin leer`
            : 'Notificaciones operativas'
        }
        title="Notificaciones operativas"
        className={`relative p-2 rounded-xl transition-all flex items-center justify-center cursor-pointer ${
          isOpen
            ? 'bg-charcoal/10 dark:bg-mineral-field text-champagne-gold'
            : 'text-ash-muted dark:text-ash hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field'
        }`}
      >
        <Bell className={`w-5 h-5 transition-transform ${isRinging ? 'animate-bounce text-champagne-gold' : ''}`} />

        {unreadCount > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center shadow-sm ${
              hasCriticalUnread
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-champagne-gold text-obsidian'
            }`}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {muted && (
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-obsidian border border-charcoal flex items-center justify-center text-red-400"
          >
            <VolumeX className="w-2.5 h-2.5" />
          </span>
        )}
      </button>

      {isOpen && (
        <NotificationPopover
          notifications={notifications}
          readSet={readSet}
          onSelect={handleSelect}
          onResolveAlert={(alertId, note) => resolveAlert({ alertId, note })}
          onResolveSos={(sosEventId, note) => resolveSos({ sosEventId, note })}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
