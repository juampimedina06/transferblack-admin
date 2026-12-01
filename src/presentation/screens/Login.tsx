import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuthStore } from '../auth/store/useAuthStore';
import { authActions } from '../../core/auth/action/auth.actions';
import { AuthError } from '../../core/auth/interface/auth.interface';
import transferLogo from '../../assets/img/logo_transferblack_sinfodo.png';
import { Button, Input } from '../components/common';
import { AnimatedNumber } from '../components/common/AnimatedNumber';
import { useLandingStats } from '../auth/hooks/useLandingStats';

const loginSchema = z.object({
  email: z.string().email('Formato de email inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const Login = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [errorMsg, setErrorMsg] = useState('');
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const { data: landingStats } = useLandingStats();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (lockoutSeconds <= 0) return;

    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: LoginFormValues) => {
    if (lockoutSeconds > 0) return;
    setErrorMsg('');
    try {
      const response = await authActions.login(data.email, data.password);
      setSession(response);
      navigate('/dashboard');
    } catch (error: unknown) {
      if (error instanceof AuthError) {
        if (error.status === 429) {
          const seconds = error.retryAfter && error.retryAfter > 0 ? error.retryAfter : 60;
          setLockoutSeconds(seconds);
          setErrorMsg('');
          return;
        }
        setErrorMsg(error.message);
      } else {
        setErrorMsg('Error al intentar iniciar sesión. Intente más tarde.');
      }
    }
  };

  return (
    <div className="flex min-h-screen font-montserrat">
      {/* Lado Izquierdo - Branding */}
      <div className="hidden lg:flex w-1/2 bg-obsidian relative flex-col justify-center text-platinum overflow-hidden p-12 lg:p-24 border-r border-charcoal">
        {/* Marca de agua (Watermark logo gigante) */}
        <img
          src={transferLogo}
          alt="Transfer Black Logo"
          className="absolute -right-[20%] top-1/2 -translate-y-1/2 w-[850px] opacity-[0.035] select-none pointer-events-none"
        />

        {/* Header Superior */}
        <div className="absolute top-12 left-12 lg:left-24 flex items-center gap-3">
          <img
            src={transferLogo}
            alt="Transfer Black"
            width={44}
            height={44}
            className="h-11 w-auto"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display font-bold tracking-[0.18em] text-sm text-platinum">
              TRANSFER BLACK
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne-gold mt-1">
              Panel de Operaciones
            </span>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="relative z-10 max-w-lg mt-10">
          <h1 className="font-display text-4xl lg:text-5xl font-bold mb-6 leading-[1.1] text-platinum">
            Traslados privados con<br />estándar corporativo.
          </h1>
          <p className="text-ash text-lg mb-12 leading-relaxed">
            Consola de operaciones para la flota de Córdoba. Aprobación de conductores, monitoreo de viajes en curso y liquidaciones.
          </p>

          <div className="border-t border-charcoal pt-8 flex gap-8">
            <div>
              <div className="font-display text-champagne-gold font-bold text-2xl mb-1">
                <AnimatedNumber value={landingStats?.activeDrivers ?? 318} />
              </div>
              <div className="text-ash-muted text-xs uppercase tracking-wider">conductores activos</div>
            </div>
            <div>
              <div className="font-display text-champagne-gold font-bold text-2xl mb-1">
                <AnimatedNumber value={landingStats?.corporateCompanies ?? 24} />
              </div>
              <div className="text-ash-muted text-xs uppercase tracking-wider">cuentas corporativas</div>
            </div>
            <div>
              <div className="font-display text-champagne-gold font-bold text-2xl mb-1">
                <AnimatedNumber value={landingStats?.categories?.length ?? 2} />
              </div>
              <div className="text-ash-muted text-xs uppercase tracking-wider">
                categorías: {landingStats?.categories ? landingStats.categories.join(' y ') : 'Essential y Comfort'}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Inferior */}
        <div className="absolute bottom-12 left-12 lg:left-24 text-ash-muted text-xs">
          Acceso restringido al equipo de operaciones. Toda actividad queda registrada.
        </div>
      </div>

      {/* Lado Derecho - Formulario */}
      <div className="w-full lg:w-1/2 bg-platinum dark:bg-obsidian flex flex-col justify-center px-8 lg:px-32 transition-colors">
        <div className="w-full max-w-sm mx-auto">
          <div className="mb-8 text-left">
            <h2 className="font-display text-3xl font-bold text-obsidian dark:text-platinum mb-2 tracking-tight">Ingresar al panel</h2>
            <p className="text-ash-muted dark:text-ash text-sm">Usá tu cuenta de operaciones de Transfer Black.</p>
          </div>

          {lockoutSeconds > 0 ? (
            <div className="mb-6 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-lg text-sm text-center border border-red-200 dark:border-red-800/40">
              Demasiados intentos fallidos. Intente nuevamente en {lockoutSeconds} segundos
            </div>
          ) : errorMsg ? (
            <div className="mb-6 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-lg text-sm text-center border border-red-200 dark:border-red-800/40">
              {errorMsg}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              type="email"
              label="Correo electrónico"
              {...register('email')}
              placeholder="micaela.ferreyra@transferblack.com.ar"
              error={errors.email?.message}
            />

            <Input
              type={showPassword ? 'text' : 'password'}
              label="Contraseña"
              {...register('password')}
              placeholder="••••••••"
              error={errors.password?.message}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-1 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              }
            />

            <div className="flex items-center justify-end pt-0.5">
              <Link
                to="/recuperar-password"
                className="text-xs text-gray-600 dark:text-gray-400 hover:text-obsidian dark:hover:text-champagne-gold font-medium transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              isLoading={isSubmitting}
              disabled={isSubmitting || lockoutSeconds > 0}
              className="mt-2 font-bold"
            >
              {lockoutSeconds > 0 ? `Reintentar en ${lockoutSeconds}s` : 'Ingresar'}
            </Button>
          </form>

          <div className="mt-8 border-t border-gray-100 dark:border-dark-border pt-6">
            <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
              ¿Problemas para entrar? Escribinos a soporte@transferblack.com.ar o al<br />+54 351 421-8890.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
