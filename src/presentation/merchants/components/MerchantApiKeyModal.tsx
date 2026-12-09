import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound, X } from 'lucide-react';
import { Button } from '../../components/common';

interface MerchantApiKeyModalProps {
  merchantName: string;
  apiKey: string | null;
  onClose: () => void;
}

export const MerchantApiKeyModal: React.FC<MerchantApiKeyModalProps> = ({
  merchantName,
  apiKey,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!apiKey) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in insecure contexts.
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="API Key del comercio"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-obsidian border border-gray-200 dark:border-charcoal shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-gray-100 dark:border-charcoal flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-champagne-gold/15 border border-champagne-gold/35 text-champagne-gold flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900 dark:text-white truncate">
                API Key generada
              </h2>
              <p className="text-xs text-gray-500 dark:text-ash truncate">{merchantName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Guardá esta clave ahora.</strong> Por seguridad se muestra una única vez y
              permite al comercio validar y canjear cupones QR.
            </span>
          </div>

          <div className="p-3 rounded-xl bg-gray-100 dark:bg-dark-card border border-gray-200 dark:border-dark-border flex items-center justify-between gap-3">
            <code className="font-mono text-xs text-gray-900 dark:text-champagne-gold break-all select-all">
              {apiKey}
            </code>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              onClick={handleCopy}
            >
              {copied ? 'Copiada' : 'Copiar'}
            </Button>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 dark:border-charcoal bg-gray-50/60 dark:bg-dark-card/60 flex justify-end">
          <Button type="button" variant="primary" onClick={onClose}>
            Ya la guardé
          </Button>
        </div>
      </div>
    </div>
  );
};
