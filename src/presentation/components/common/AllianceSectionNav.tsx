import React from 'react';
import { NavLink } from 'react-router-dom';
import { Store, Tag, Ticket } from 'lucide-react';
import clsx from 'clsx';

const ALLIANCE_TABS = [
  {
    to: '/comercios',
    step: '1',
    label: 'Comercios',
    shortLabel: 'Comercios',
    hint: 'Locales adheridos',
    Icon: Store,
  },
  {
    to: '/promociones',
    step: '2',
    label: 'Promociones',
    shortLabel: 'Promociones',
    hint: 'Descuentos y reglas',
    Icon: Tag,
  },
  {
    to: '/vouchers',
    step: '3',
    label: 'Vouchers y métricas',
    shortLabel: 'Vouchers',
    hint: 'Emisión, canjes y CSV',
    Icon: Ticket,
  },
] as const;

interface AllianceSectionNavProps {
  variant?: 'default' | 'compact';
}

export const AllianceSectionNav: React.FC<AllianceSectionNavProps> = ({
  variant = 'default',
}) => {
  if (variant === 'compact') {
    return (
      <nav
        aria-label="Módulos de beneficios y vouchers"
        className="inline-flex items-center p-1 rounded-full bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border shadow-sm"
      >
        {ALLIANCE_TABS.map(({ to, shortLabel }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx(
                'px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-medium transition-all duration-200 whitespace-nowrap',
                isActive
                  ? 'bg-obsidian dark:bg-white/10 text-champagne-gold font-semibold shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white',
              )
            }
          >
            {shortLabel}
          </NavLink>
        ))}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Módulos de beneficios y vouchers"
      className="bg-white dark:bg-dark-surface border border-gray-200/80 dark:border-dark-border rounded-2xl p-1.5 shadow-sm"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
        {ALLIANCE_TABS.map(({ to, step, label, hint, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-obsidian dark:bg-champagne-gold text-white dark:text-obsidian shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={clsx(
                    'w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0',
                    isActive
                      ? 'bg-white/15 dark:bg-obsidian/15 text-champagne-gold dark:text-obsidian'
                      : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400',
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-bold leading-tight truncate">
                    {step}. {label}
                  </p>
                  <p
                    className={clsx(
                      'text-[11px] leading-tight truncate mt-0.5',
                      isActive
                        ? 'text-gray-300 dark:text-obsidian/75'
                        : 'text-gray-400 dark:text-gray-500',
                    )}
                  >
                    {hint}
                  </p>
                </div>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
