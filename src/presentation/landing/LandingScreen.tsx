import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import heroSedanImg from '../../assets/landing/hero-sedan.jpg';
import { LandingNavbar } from './components/LandingNavbar';
import { HeroActionWidget } from './components/HeroActionWidget';
import { ServicesBentoGrid } from './components/ServicesBentoGrid';
import { CorporateSection } from './components/CorporateSection';
import { SafetyVaultSection } from './components/SafetyVaultSection';
import { DriversRecruitmentSection } from './components/DriversRecruitmentSection';
import { FaqSection } from './components/FaqSection';
import { LandingFooter } from './components/LandingFooter';
import { PassengerAppFloatingDock } from './components/PassengerAppFloatingDock';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import {
  BlurText,
  InfiniteMarquee,
  ShinyText,
} from './components/motion/ReactBitsPrimitives';

const MARQUEE_ITEMS = [
  'CATEGORÍA PRIORIDAD',
  'ENTREVISTA PRESENCIAL EN CÓRDOBA',
  'ORDENANZA 13.549',
  'MODO INVITADO /TRACK',
  'TRANSFER BLACK EMPRESAS',
  'GRÚA, COLECTIVO Y FLETE',
  'COMISIONES SIEMPRE TRANSPARENTES',
  'MESA OPERATIVA 24/7',
] as const;

export const LandingScreen: React.FC = () => {
  const [cookiePreferencesOpen, setCookiePreferencesOpen] = useState(false);

  useEffect(() => {
    document.title = 'Transfer Black · Movilidad Ejecutiva y Corporativa en Córdoba';
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip bg-platinum dark:bg-obsidian text-obsidian dark:text-platinum font-montserrat transition-colors selection:bg-champagne-gold selection:text-obsidian">
      <LandingNavbar />

      <main>
        {/* FULL-BLEED CINEMATIC HERO WITH REAL EDITORIAL PHOTOGRAPHY */}
        <section
          id="viajar"
          className="relative min-h-[88vh] lg:min-h-[92vh] flex items-center bg-obsidian text-platinum overflow-hidden pt-20 pb-14 sm:pt-28 sm:pb-24"
        >
          {/* Background Photo + Cinematic Obsidian Gradient */}
          <img
            src={heroSedanImg}
            alt="Vehículo ejecutivo Transfer Black en avenida de noche"
            width={1920}
            height={1080}
            className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-obsidian via-obsidian/90 to-obsidian/55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian/65"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Column: Open Editorial Typography (No boxed card) */}
              <div className="lg:col-span-6 space-y-5 sm:space-y-7">
                <p className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full tb-mineral-surface tb-mineral-surface-gold text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.2em] sm:tracking-[0.22em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-champagne-gold shrink-0" />
                  <ShinyText>Movilidad Ejecutiva y Corporativa · Córdoba</ShinyText>
                </p>

                <h1 className="font-display text-3xl sm:text-5xl xl:text-[56px] font-bold tracking-tight text-platinum leading-[1.08]">
                  <BlurText
                    text="Movete con prioridad. Viajá con estándar ejecutivo."
                    highlightWords={['prioridad', 'estándar', 'ejecutivo']}
                  />
                </h1>

                <p className="text-sm sm:text-lg text-ash leading-relaxed max-w-xl">
                  Traslados inmediatos, reservas al aeropuerto, cuentas corporativas por PIN y logística especial con conductores entrevistados presencialmente en Córdoba.
                </p>

                {/* Trust micro-items */}
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-platinum">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-mineral/90 border border-emerald-400/35 text-emerald-300 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Sin altas automáticas: entrevista en persona
                  </span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full tb-mineral-surface text-platinum font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-champagne-gold" />
                    Auditoría Ordenanza 13.549
                  </span>
                </div>
              </div>

              {/* Right Column: Translucent Functional Utility Widget (Uber-style) */}
              <div className="lg:col-span-6">
                <HeroActionWidget />
              </div>
            </div>
          </div>
        </section>

        {/* REACT BITS INFINITE MARQUEE RIBBON */}
        <InfiniteMarquee items={MARQUEE_ITEMS} />

        {/* OPEN EDITORIAL SERVICES SECTION (NO BOXED CARDS) */}
        <ServicesBentoGrid />

        {/* FULL-BLEED 50/50 EDITORIAL CORPORATE SPLIT WITH PHOTO */}
        <CorporateSection />

        {/* EDITORIAL SAFETY SECTION WITH CHAUFFEUR PORTRAIT + 7-POINT ACCORDION */}
        <SafetyVaultSection />

        {/* FULL-BLEED 50/50 DRIVERS SECTION WITH COCKPIT PHOTO */}
        <DriversRecruitmentSection />

        {/* OPEN HAIRLINE FAQ ACCORDION */}
        <FaqSection />
      </main>

      {/* MONUMENTAL MEGA-FOOTER WITH COOKIE PREFERENCES TRIGGER */}
      <LandingFooter onOpenCookiePreferences={() => setCookiePreferencesOpen(true)} />

      {/* LEGAL COOKIE CONSENT BANNER & GRANULAR PREFERENCES MODAL (Bottom-Left) */}
      <CookieConsentBanner
        externalOpen={cookiePreferencesOpen}
        onExternalClose={() => setCookiePreferencesOpen(false)}
      />

      {/* PERSISTENT FLOATING PASSENGER APP QR & DOWNLOAD DOCK (Bottom-Right) */}
      <PassengerAppFloatingDock />
    </div>
  );
};

export default LandingScreen;
