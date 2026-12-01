import React from 'react';
import { Lock } from 'lucide-react';
import { useSecurityVaultStore } from '../store/useSecurityVaultStore';

interface ProtectedAmountProps {
  children: React.ReactNode;
  placeholder?: string;
  reason?: string;
  className?: string;
}

/**
 * Oculta montos financieros mientras el panel está en Modo Privado.
 * Hacer click abre el modal de verificación para revelar los importes.
 */
export const ProtectedAmount: React.FC<ProtectedAmountProps> = ({
  children,
  placeholder = '$ ••••••',
  reason = 'Ingresá la clave operativa para ver los montos financieros.',
  className = '',
}) => {
  const elevationToken = useSecurityVaultStore((s) => s.elevationToken);
  const expiresAtMs = useSecurityVaultStore((s) => s.expiresAtMs);
  const requestUnlock = useSecurityVaultStore((s) => s.requestUnlock);

  const isUnlocked = Boolean(elevationToken && expiresAtMs && Date.now() < expiresAtMs);

  if (isUnlocked) {
    return <span className={className}>{children}</span>;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        requestUnlock(reason);
      }}
      title="Monto protegido · Click para desbloquear"
      className={`inline-flex items-center gap-1.5 text-ash-muted dark:text-ash hover:text-champagne-gold transition-colors cursor-pointer select-none ${className}`}
    >
      <span className="tracking-widest font-mono">{placeholder}</span>
      <Lock className="w-3.5 h-3.5 text-champagne-gold/80 shrink-0" />
    </button>
  );
};
