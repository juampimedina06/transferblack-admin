import React from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useSecurityVaultStore } from '../store/useSecurityVaultStore';

interface VaultProtectedSectionProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

/**
 * Cubre pantallas financieras o de configuración crítica mientras el Modo Privado
 * está activo, evitando exposición visual o acciones no autorizadas en la oficina.
 */
export const VaultProtectedSection: React.FC<VaultProtectedSectionProps> = ({
  title,
  description,
  children,
}) => {
  const elevationToken = useSecurityVaultStore((s) => s.elevationToken);
  const expiresAtMs = useSecurityVaultStore((s) => s.expiresAtMs);
  const requestUnlock = useSecurityVaultStore((s) => s.requestUnlock);

  const isUnlocked = Boolean(elevationToken && expiresAtMs && Date.now() < expiresAtMs);

  if (isUnlocked) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl tb-admin-card p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-champagne-gold/15 border border-champagne-gold/40 text-[#8A6A1E] dark:text-champagne-gold flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-champagne-gold">
            Sección protegida · Modo Privado
          </p>
          <h2 className="font-display text-xl font-bold text-obsidian dark:text-platinum">
            {title}
          </h2>
          <p className="text-sm text-obsidian/70 dark:text-ash leading-relaxed">
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => requestUnlock(`Ingresá la clave operativa para acceder a ${title}.`)}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full tb-btn-electrum text-sm font-bold cursor-pointer w-full"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Desbloquear con clave operativa</span>
        </button>
      </div>
    </div>
  );
};
