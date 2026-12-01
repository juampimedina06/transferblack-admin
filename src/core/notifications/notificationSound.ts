import type { NotificationSoundLevel } from './notifications.types';

let audioContext: AudioContext | null = null;
let unlockBound = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioContext) {
    audioContext = new Ctx();
  }
  return audioContext;
}

export function bindAudioUnlock(): void {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

export function isAudioUnlocked(): boolean {
  return Boolean(audioContext && audioContext.state === 'running');
}

function scheduleTone(
  ctx: AudioContext,
  frequency: number,
  startOffsetSec: number,
  durationSec: number,
  volume: number,
  type: OscillatorType = 'sine',
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Reproduce un tono sintetizado diferenciado según prioridad operativa:
 * - sos: secuencia urgente de 3 pulsos agudos
 * - critical: doble chime metálico armónico
 * - info: pulso suave único
 */
export async function playNotificationSound(
  level: NotificationSoundLevel,
  volume = 0.25,
): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    return false;
  }

  if (ctx.state !== 'running') return false;

  const clampedVol = Math.min(0.6, Math.max(0.05, volume));

  if (level === 'sos') {
    scheduleTone(ctx, 880, 0, 0.18, clampedVol, 'sawtooth');
    scheduleTone(ctx, 1174.66, 0.2, 0.18, clampedVol, 'sawtooth');
    scheduleTone(ctx, 880, 0.42, 0.18, clampedVol, 'sawtooth');
    scheduleTone(ctx, 1174.66, 0.62, 0.22, clampedVol, 'sawtooth');
    return true;
  }

  if (level === 'critical') {
    scheduleTone(ctx, 739.99, 0, 0.16, clampedVol * 0.9, 'triangle');
    scheduleTone(ctx, 987.77, 0.17, 0.24, clampedVol, 'triangle');
    return true;
  }

  // info (P2 / P3)
  scheduleTone(ctx, 587.33, 0, 0.18, clampedVol * 0.65, 'sine');
  return true;
}

export function showBrowserDesktopNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  if (!document.hidden) return;

  try {
    new Notification(title, {
      body,
      tag: 'transferblack-admin-alert',
    });
  } catch {
    // Ignore restricted notification environments
  }
}
