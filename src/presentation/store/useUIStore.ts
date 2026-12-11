import { create } from 'zustand';
import type {
  WorkspaceBackgroundIntensity,
  WorkspaceBackgroundPresetId,
} from '../settings/workspaceBackgrounds';

type Theme = 'light' | 'dark';

const STORAGE_KEYS = {
  theme: 'theme',
  sidebarCollapsed: 'sidebar_collapsed',
  bgPreset: 'tb_admin_bg_preset',
  bgCustom: 'tb_admin_bg_custom',
  bgIntensity: 'tb_admin_bg_intensity',
  bgBlur: 'tb_admin_bg_blur',
} as const;

const VALID_PRESETS: WorkspaceBackgroundPresetId[] = [
  'aurora',
  'grid',
  'sedan',
  'cockpit',
  'corporate',
  'chauffeur',
  'none',
  'custom',
];

const VALID_INTENSITIES: WorkspaceBackgroundIntensity[] = ['subtle', 'balanced', 'vivid'];

interface UIState {
  theme: Theme;
  isSidebarCollapsed: boolean;
  backgroundPreset: WorkspaceBackgroundPresetId;
  customBackgroundDataUrl: string | null;
  backgroundIntensity: WorkspaceBackgroundIntensity;
  backgroundBlur: boolean;
  toggleTheme: () => void;
  toggleSidebarCollapsed: () => void;
  setTheme: (theme: Theme) => void;
  setBackgroundPreset: (preset: WorkspaceBackgroundPresetId) => void;
  setCustomBackground: (dataUrl: string) => boolean;
  clearCustomBackground: () => void;
  setBackgroundIntensity: (intensity: WorkspaceBackgroundIntensity) => void;
  setBackgroundBlur: (blur: boolean) => void;
}

const safeGet = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSet = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

const safeRemove = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
};

const getInitialTheme = (): Theme => {
  const savedTheme = safeGet(STORAGE_KEYS.theme) as Theme | null;
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme;
  }
  return 'dark';
};

const getInitialCollapsed = (): boolean => {
  const saved = safeGet(STORAGE_KEYS.sidebarCollapsed);
  return saved ? saved === 'true' : false;
};

const getInitialBgPreset = (): WorkspaceBackgroundPresetId => {
  const saved = safeGet(STORAGE_KEYS.bgPreset) as WorkspaceBackgroundPresetId | null;
  if (saved && VALID_PRESETS.includes(saved)) {
    if (saved === 'custom' && !safeGet(STORAGE_KEYS.bgCustom)) {
      return 'aurora';
    }
    return saved;
  }
  return 'aurora';
};

const getInitialBgIntensity = (): WorkspaceBackgroundIntensity => {
  const saved = safeGet(STORAGE_KEYS.bgIntensity) as WorkspaceBackgroundIntensity | null;
  return saved && VALID_INTENSITIES.includes(saved) ? saved : 'balanced';
};

const getInitialBgBlur = (): boolean => {
  const saved = safeGet(STORAGE_KEYS.bgBlur);
  return saved === null ? true : saved === 'true';
};

const applyThemeToDOM = (theme: Theme) => {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
};

const initialTheme = getInitialTheme();
applyThemeToDOM(initialTheme);

export const useUIStore = create<UIState>((set) => ({
  theme: initialTheme,
  isSidebarCollapsed: getInitialCollapsed(),
  backgroundPreset: getInitialBgPreset(),
  customBackgroundDataUrl: safeGet(STORAGE_KEYS.bgCustom),
  backgroundIntensity: getInitialBgIntensity(),
  backgroundBlur: getInitialBgBlur(),

  toggleTheme: () => {
    set((state) => {
      const nextTheme: Theme = state.theme === 'dark' ? 'light' : 'dark';
      safeSet(STORAGE_KEYS.theme, nextTheme);
      applyThemeToDOM(nextTheme);
      return { theme: nextTheme };
    });
  },

  setTheme: (theme: Theme) => {
    safeSet(STORAGE_KEYS.theme, theme);
    applyThemeToDOM(theme);
    set({ theme });
  },

  toggleSidebarCollapsed: () => {
    set((state) => {
      const nextCollapsed = !state.isSidebarCollapsed;
      safeSet(STORAGE_KEYS.sidebarCollapsed, String(nextCollapsed));
      return { isSidebarCollapsed: nextCollapsed };
    });
  },

  setBackgroundPreset: (preset) => {
    safeSet(STORAGE_KEYS.bgPreset, preset);
    set({ backgroundPreset: preset });
  },

  setCustomBackground: (dataUrl) => {
    const ok = safeSet(STORAGE_KEYS.bgCustom, dataUrl);
    if (!ok) return false;
    safeSet(STORAGE_KEYS.bgPreset, 'custom');
    set({ customBackgroundDataUrl: dataUrl, backgroundPreset: 'custom' });
    return true;
  },

  clearCustomBackground: () => {
    safeRemove(STORAGE_KEYS.bgCustom);
    safeSet(STORAGE_KEYS.bgPreset, 'aurora');
    set({ customBackgroundDataUrl: null, backgroundPreset: 'aurora' });
  },

  setBackgroundIntensity: (intensity) => {
    safeSet(STORAGE_KEYS.bgIntensity, intensity);
    set({ backgroundIntensity: intensity });
  },

  setBackgroundBlur: (blur) => {
    safeSet(STORAGE_KEYS.bgBlur, String(blur));
    set({ backgroundBlur: blur });
  },
}));
