import React from 'react';
import clsx from 'clsx';
import { useUIStore } from '../../store/useUIStore';
import {
  getPresetImageUrl,
  type WorkspaceBackgroundIntensity,
} from '../../settings/workspaceBackgrounds';

const IMAGE_OPACITY_DARK: Record<WorkspaceBackgroundIntensity, string> = {
  subtle: 'opacity-20',
  balanced: 'opacity-35',
  vivid: 'opacity-50',
};

const IMAGE_OPACITY_LIGHT: Record<WorkspaceBackgroundIntensity, string> = {
  subtle: 'opacity-10',
  balanced: 'opacity-20',
  vivid: 'opacity-30',
};

const CSS_EFFECT_OPACITY: Record<WorkspaceBackgroundIntensity, string> = {
  subtle: 'opacity-60',
  balanced: 'opacity-100',
  vivid: 'opacity-100',
};

export const WorkspaceBackgroundLayer: React.FC = () => {
  const theme = useUIStore((state) => state.theme);
  const preset = useUIStore((state) => state.backgroundPreset);
  const customDataUrl = useUIStore((state) => state.customBackgroundDataUrl);
  const intensity = useUIStore((state) => state.backgroundIntensity);
  const blur = useUIStore((state) => state.backgroundBlur);

  if (preset === 'none') return null;

  const imageUrl = getPresetImageUrl(preset, customDataUrl);

  if (imageUrl) {
    const opacityClass =
      theme === 'dark' ? IMAGE_OPACITY_DARK[intensity] : IMAGE_OPACITY_LIGHT[intensity];

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
      >
        <img
          src={imageUrl}
          alt=""
          className={clsx(
            'w-full h-full object-cover object-center transition-all duration-500',
            opacityClass,
            blur ? 'blur-[2px] scale-105' : 'scale-100',
          )}
        />
        {/* Adaptive atmospheric gradient veil for guaranteed text & card contrast */}
        <div
          className={clsx(
            'absolute inset-0 transition-colors duration-300',
            theme === 'dark'
              ? 'bg-gradient-to-b from-obsidian/70 via-obsidian/55 to-obsidian/85'
              : 'bg-gradient-to-b from-platinum/80 via-platinum/70 to-platinum/90',
          )}
        />
      </div>
    );
  }

  if (preset === 'aurora') {
    const boost = intensity === 'vivid' ? 1.35 : intensity === 'subtle' ? 0.6 : 1;
    return (
      <div
        aria-hidden="true"
        className={clsx(
          'pointer-events-none absolute inset-0 overflow-hidden select-none z-0 transition-opacity duration-500',
          CSS_EFFECT_OPACITY[intensity],
        )}
      >
        <div
          className="absolute -top-32 left-1/4 w-[42rem] h-[42rem] rounded-full blur-3xl"
          style={{
            background:
              theme === 'dark'
                ? `radial-gradient(circle, rgba(223, 190, 106, ${0.14 * boost}) 0%, rgba(223, 190, 106, 0) 68%)`
                : `radial-gradient(circle, rgba(212, 175, 55, ${0.16 * boost}) 0%, rgba(212, 175, 55, 0) 68%)`,
          }}
        />
        <div
          className="absolute bottom-0 right-0 w-[38rem] h-[38rem] rounded-full blur-3xl"
          style={{
            background:
              theme === 'dark'
                ? `radial-gradient(circle, rgba(99, 102, 241, ${0.12 * boost}) 0%, rgba(99, 102, 241, 0) 70%)`
                : `radial-gradient(circle, rgba(148, 163, 184, ${0.18 * boost}) 0%, rgba(148, 163, 184, 0) 70%)`,
          }}
        />
      </div>
    );
  }

  if (preset === 'grid') {
    const lineColor =
      theme === 'dark'
        ? intensity === 'vivid'
          ? 'rgba(241, 242, 246, 0.07)'
          : intensity === 'subtle'
            ? 'rgba(241, 242, 246, 0.03)'
            : 'rgba(241, 242, 246, 0.05)'
        : intensity === 'vivid'
          ? 'rgba(15, 23, 42, 0.07)'
          : intensity === 'subtle'
            ? 'rgba(15, 23, 42, 0.03)'
            : 'rgba(15, 23, 42, 0.05)';

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
            backgroundSize: '42px 42px',
          }}
        />
        <div
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-[48rem] h-[22rem] rounded-full blur-3xl"
          style={{
            background:
              theme === 'dark'
                ? 'radial-gradient(ellipse, rgba(223, 190, 106, 0.11) 0%, rgba(223, 190, 106, 0) 72%)'
                : 'radial-gradient(ellipse, rgba(212, 175, 55, 0.12) 0%, rgba(212, 175, 55, 0) 72%)',
          }}
        />
      </div>
    );
  }

  return null;
};
