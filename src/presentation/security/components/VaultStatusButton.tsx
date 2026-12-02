import React, { useEffect, useState } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import { useSecurityVaultStore } from '../store/useSecurityVaultStore';

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const VaultStatusButton: React.FC = () => {
  const elevationToken = useSecurityVaultStore((s) => s.elevationToken);
  const expiresAtMs = useSecurityVaultStore((s) => s.expiresAtMs);
  const lock = useSecurityVaultStore((s) => s.lock);
  const requestUnlock = useSecurityVaultStore((s) => s.requestUnlock);

  const [nowMs, setNowMs] = useState(() => Date.now());

  const isUnlocked = Boolean(elevationToken && expiresAtMs && nowMs < expiresAtMs);

  useEffect(() => {
    if (!elevationToken || !expiresAtMs) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= expiresAtMs) {
        lock();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [elevationToken, expiresAtMs, lock]);

  if (isUnlocked && expiresAtMs) {
    return (
      <button
        type="button"
        onClick={lock}
        title="Bóveda desbloqueada. Hacé click para bloquear inmediatamente."
        aria-label="Bloquear modo privado"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
      >
        <LockOpen className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline font-mono">{formatRemaining(expiresAtMs - nowMs)}</span>
        <span className="hidden xl:inline text-[11px] font-semibold opacity-80">· Bloquear</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() =>
        requestUnlock('Ingresá la clave operativa para ver montos y habilitar acciones financieras.')
      }
      title="Modo privado activo: los montos están ocultos. Hacé click para desbloquear."
      aria-label="Desbloquear modo privado"
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-champagne-gold/15 border border-champagne-gold/40 text-[#8A6A1E] dark:text-champagne-gold hover:bg-champagne-gold/25 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
    >
      <Lock className="w-3.5 h-3.5 shrink-0" />
      <span className="hidden sm:inline">Modo Privado</span>
    </button>
  );
};
