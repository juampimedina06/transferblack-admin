import { create } from 'zustand';
import type { AdminSosEvent } from '../../../core/notifications/notifications.types';

const STORAGE_KEY = 'tb_admin_notifications_prefs_v1';
const MAX_READ_IDS = 200;

interface StoredPrefs {
  readIds: string[];
  muted: boolean;
  desktopEnabled: boolean;
}

function loadPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { readIds: [], muted: false, desktopEnabled: false };
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.slice(-MAX_READ_IDS) : [],
      muted: Boolean(parsed.muted),
      desktopEnabled: Boolean(parsed.desktopEnabled),
    };
  } catch {
    return { readIds: [], muted: false, desktopEnabled: false };
  }
}

function savePrefs(prefs: StoredPrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

interface NotificationsState {
  readIds: string[];
  muted: boolean;
  desktopEnabled: boolean;
  activeSosAlerts: AdminSosEvent[];
  silencedSosIds: string[];
  lastNewNotificationAt: number | null;
  markRead: (id: string) => void;
  markAllRead: (ids: string[]) => void;
  toggleMuted: () => void;
  setDesktopEnabled: (enabled: boolean) => void;
  addSosAlert: (event: AdminSosEvent) => void;
  syncOpenSosAlerts: (events: AdminSosEvent[]) => void;
  removeSosAlert: (id: string) => void;
  acknowledgeSosAlert: (id: string) => void;
  triggerBellPulse: () => void;
}

const initialPrefs = loadPrefs();

export const useNotificationsStore = create<NotificationsState>((set) => ({
  readIds: initialPrefs.readIds,
  muted: initialPrefs.muted,
  desktopEnabled: initialPrefs.desktopEnabled,
  activeSosAlerts: [],
  silencedSosIds: [],
  lastNewNotificationAt: null,

  markRead: (id) =>
    set((state) => {
      if (state.readIds.includes(id)) return state;
      const next = [...state.readIds, id].slice(-MAX_READ_IDS);
      savePrefs({ readIds: next, muted: state.muted, desktopEnabled: state.desktopEnabled });
      return { readIds: next };
    }),

  markAllRead: (ids) =>
    set((state) => {
      const merged = Array.from(new Set([...state.readIds, ...ids])).slice(-MAX_READ_IDS);
      savePrefs({ readIds: merged, muted: state.muted, desktopEnabled: state.desktopEnabled });
      return { readIds: merged };
    }),

  toggleMuted: () =>
    set((state) => {
      const muted = !state.muted;
      savePrefs({ readIds: state.readIds, muted, desktopEnabled: state.desktopEnabled });
      return { muted };
    }),

  setDesktopEnabled: (desktopEnabled) =>
    set((state) => {
      savePrefs({ readIds: state.readIds, muted: state.muted, desktopEnabled });
      return { desktopEnabled };
    }),

  addSosAlert: (event) =>
    set((state) => {
      if (state.activeSosAlerts.some((item) => item.id === event.id)) {
        return state;
      }
      return {
        activeSosAlerts: [event, ...state.activeSosAlerts],
        silencedSosIds: state.silencedSosIds.filter((id) => id !== event.id),
        lastNewNotificationAt: Date.now(),
      };
    }),

  syncOpenSosAlerts: (events) =>
    set(() => ({
      activeSosAlerts: events,
    })),

  removeSosAlert: (id) =>
    set((state) => ({
      activeSosAlerts: state.activeSosAlerts.filter((item) => item.id !== id),
      silencedSosIds: state.silencedSosIds.filter((sid) => sid !== id),
    })),

  acknowledgeSosAlert: (id) =>
    set((state) => ({
      silencedSosIds: state.silencedSosIds.includes(id)
        ? state.silencedSosIds
        : [...state.silencedSosIds, id],
    })),

  triggerBellPulse: () => set({ lastNewNotificationAt: Date.now() }),
}));
