import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle, HelpCircle } from 'lucide-react';
import transferLogo from '../../assets/img/logo_transferblack_sinfodo.png';
import { buildReturnToAppTarget, type PaymentOutcome } from './returnToApp.utils';

/**
 * Pagina puente HTTPS para volver a la app despues de un checkout de
 * Mercado Pago (`/volver-a-la-app`). Mercado Pago no puede abrir un esquema
 * personalizado directamente como `back_url`, asi que redirige a esta pagina,
 * que intenta el deep link correspondiente (`transferblackconductor://wallet`
 * cuando `app=driver` o `transferblack-passenger://payment-return` por defecto)
 * y ofrece un boton manual de respaldo. No depende de sesion ni llama a la API.
 */
export default function ReturnToAppScreen() {
  const [searchParams] = useSearchParams();
  const attemptedRedirectRef = useRef(false);

  const target = useMemo(() => buildReturnToAppTarget(searchParams), [searchParams]);

  useEffect(() => {
    document.title = target.pageTitle;
  }, [target.pageTitle]);

  useEffect(() => {
    // Un solo intento automatico al cargar: si el usuario ya volvio a la app
    // (o la cerro), no queremos reabrir el deep link en cada re-render.
    if (attemptedRedirectRef.current) {
      return;
    }
    attemptedRedirectRef.current = true;
    window.location.href = target.deepLink;
  }, [target.deepLink]);

  const copy = OUTCOME_COPY[target.outcome];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-4 py-10 font-montserrat text-center">
      <img src={transferLogo} alt="Transfer Black" className="mb-8 h-8 w-auto" />

      <div className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full ${copy.badgeClass}`}>
        <copy.Icon className="h-7 w-7" />
      </div>

      <h1 className="mb-2 text-xl font-bold text-white">{target.heading}</h1>
      <p className="mb-1 max-w-sm text-sm text-gray-400">{copy.description}</p>

      <a
        href={target.deepLink}
        className="mt-6 inline-flex items-center justify-center rounded-full tb-btn-electrum px-6 py-3 text-sm font-bold transition-all"
      >
        {target.buttonLabel}
      </a>

      <p className="mt-6 max-w-sm text-xs text-gray-500">
        Si la app no se abre, volvé a ella manualmente; tu pago se procesa igual.
      </p>
    </div>
  );
}

const OUTCOME_COPY: Record<
  PaymentOutcome,
  { description: string; badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  approved: {
    description: 'Tu pago fue aprobado.',
    badgeClass: 'bg-emerald-500/10 text-emerald-500',
    Icon: CheckCircle2,
  },
  pending: {
    description: 'Tu pago está pendiente de confirmación. Puede demorar unos minutos.',
    badgeClass: 'bg-amber-500/10 text-amber-500',
    Icon: Clock,
  },
  rejected: {
    description: 'Tu pago fue rechazado. Podés intentar de nuevo desde la app.',
    badgeClass: 'bg-red-500/10 text-red-500',
    Icon: XCircle,
  },
  unknown: {
    description: 'Estamos confirmando el resultado de tu pago.',
    badgeClass: 'bg-white/10 text-gray-400',
    Icon: HelpCircle,
  },
};
