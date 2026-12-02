import { create } from 'zustand';

interface SecurityVaultState {
  /** Token JWT de elevación: vive SOLO en RAM (nunca en localStorage). */
  elevationToken: string | null;
  expiresAtMs: number | null;
  isModalOpen: boolean;
  modalReason: string | null;
  pendingAction: (() => void) | null;

  getValidToken: () => string | null;
  isUnlocked: () => boolean;
  unlock: (token: string, expiresAtIso: string) => void;
  lock: () => void;
  requestUnlock: (reason?: string, onUnlocked?: () => void) => void;
  closeModal: () => void;
}

export const useSecurityVaultStore = create<SecurityVaultState>((set, get) => ({
  elevationToken: null,
  expiresAtMs: null,
  isModalOpen: false,
  modalReason: null,
  pendingAction: null,

  getValidToken: () => {
    const { elevationToken, expiresAtMs } = get();
    if (!elevationToken || !expiresAtMs) return null;
    if (Date.now() >= expiresAtMs) {
      set({ elevationToken: null, expiresAtMs: null });
      return null;
    }
    return elevationToken;
  },

  isUnlocked: () => {
    return get().getValidToken() !== null;
  },

  unlock: (token, expiresAtIso) => {
    const parsedMs = Date.parse(expiresAtIso);
    const expiresAtMs = Number.isNaN(parsedMs) ? Date.now() + 10 * 60 * 1000 : parsedMs;
    const callback = get().pendingAction;

    set({
      elevationToken: token,
      expiresAtMs,
      isModalOpen: false,
      modalReason: null,
      pendingAction: null,
    });

    if (callback) {
      // Ejecutar la acción pendiente una vez que el estado quedó desbloqueado
      window.setTimeout(callback, 0);
    }
  },

  lock: () => {
    set({
      elevationToken: null,
      expiresAtMs: null,
      pendingAction: null,
    });
  },

  requestUnlock: (reason, onUnlocked) => {
    if (get().isUnlocked()) {
      onUnlocked?.();
      return;
    }
    set({
      isModalOpen: true,
      modalReason: reason ?? 'Ingresá la clave operativa para acceder a información o acciones sensibles.',
      pendingAction: onUnlocked ?? null,
    });
  },

  closeModal: () => {
    set({
      isModalOpen: false,
      modalReason: null,
      pendingAction: null,
    });
  },
}));
