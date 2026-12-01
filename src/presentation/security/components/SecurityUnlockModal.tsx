import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, ShieldCheck, X } from 'lucide-react';
import { extractApiErrorMessage, extractRetryAfterSeconds } from '../../../core/api/adminApi';
import { unlockAdminVault } from '../../../core/security/securityVault.api';
import { useSecurityVaultStore } from '../store/useSecurityVaultStore';

export const SecurityUnlockModal: React.FC = () => {
  const isModalOpen = useSecurityVaultStore((s) => s.isModalOpen);
  const modalReason = useSecurityVaultStore((s) => s.modalReason);
  const unlock = useSecurityVaultStore((s) => s.unlock);
  const closeModal = useSecurityVaultStore((s) => s.closeModal);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (!isModalOpen) {
      setPassword('');
      setShowPassword(false);
      setErrorMsg(null);
    }
  }, [isModalOpen]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, closeModal]);

  if (!isModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownSeconds > 0 || isSubmitting) return;
    if (!password.trim()) {
      setErrorMsg('Ingresá la clave de seguridad.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await unlockAdminVault(password);
      unlock(result.elevationToken, result.expiresAt);
    } catch (err) {
      const retryAfter = extractRetryAfterSeconds(err);
      if (retryAfter !== null) {
        setCooldownSeconds(retryAfter);
        setErrorMsg(`Demasiados intentos fallidos. Reintentá en ${retryAfter}s.`);
      } else {
        setErrorMsg(extractApiErrorMessage(err, 'Clave operativa incorrecta.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verificación de seguridad operativa"
      onClick={closeModal}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl tb-admin-card shadow-2xl overflow-hidden"
      >
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-charcoal/10 dark:border-charcoal flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-champagne-gold/15 border border-champagne-gold/40 text-[#8A6A1E] dark:text-champagne-gold flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold text-obsidian dark:text-platinum">
                Verificación de seguridad
              </h2>
              <p className="text-[11px] text-ash-muted dark:text-ash">
                Acceso temporal protegido (auto-bloqueo automático)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            aria-label="Cerrar verificación"
            className="p-1.5 rounded-lg text-ash-muted hover:text-obsidian dark:hover:text-platinum hover:bg-charcoal/5 dark:hover:bg-mineral-field cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {modalReason && (
            <p className="text-xs text-obsidian/75 dark:text-ash leading-relaxed">
              {modalReason}
            </p>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-danger-mineral border border-red-200 dark:border-red-500/40 text-xs font-medium text-red-700 dark:text-red-300">
              {cooldownSeconds > 0
                ? `Demasiados intentos fallidos. Reintentá en ${cooldownSeconds}s.`
                : errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="vault-password-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-obsidian/75 dark:text-ash"
            >
              Clave operativa
            </label>
            <div className="relative">
              <input
                id="vault-password-input"
                type={showPassword ? 'text' : 'password'}
                autoFocus
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting || cooldownSeconds > 0}
                placeholder="Ingresá la clave de seguridad"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-white dark:bg-mineral-field border border-charcoal/20 dark:border-charcoal text-sm text-obsidian dark:text-platinum placeholder:text-ash-muted focus:outline-none focus:border-champagne-gold focus:ring-1 focus:ring-champagne-gold/30 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar clave' : 'Mostrar clave'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ash-muted hover:text-obsidian dark:hover:text-platinum cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-full tb-btn-rhodium text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || cooldownSeconds > 0}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full tb-btn-electrum text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {cooldownSeconds > 0 ? `Esperá ${cooldownSeconds}s` : 'Desbloquear'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
