import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 font-semibold border transition-colors select-none',
  {
    variants: {
      variant: {
        default:
          'bg-platinum text-obsidian/75 border-charcoal/15 dark:bg-mineral-field dark:text-ash dark:border-charcoal',
        success:
          'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-mineral dark:text-emerald-300 dark:border-emerald-400/35',
        danger:
          'bg-red-50 text-red-700 border-red-200 dark:bg-danger-mineral dark:text-red-300 dark:border-red-400/35',
        warning:
          'bg-amber-50 text-amber-800 border-amber-200 dark:bg-warning-mineral dark:text-amber-300 dark:border-amber-400/35',
        info:
          'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-400/30',
        purple:
          'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-400/30',
        gold:
          'bg-champagne-gold/15 text-[#8A6A1E] border-champagne-gold/40 dark:bg-champagne-gold/15 dark:text-champagne-gold dark:border-champagne-gold/40',
      },
      size: {
        sm: 'text-[10px] px-2 py-0.5 rounded-full',
        md: 'text-[11px] px-2.5 py-0.5 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant,
  size,
  dot = false,
  children,
  ...props
}) => {
  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full animate-pulse',
            variant === 'success' && 'bg-green-500',
            variant === 'danger' && 'bg-red-500',
            variant === 'warning' && 'bg-amber-500',
            variant === 'info' && 'bg-blue-500',
            variant === 'purple' && 'bg-purple-500',
            variant === 'gold' && 'bg-champagne-gold',
            (!variant || variant === 'default') && 'bg-gray-400'
          )}
        />
      )}
      {children}
    </span>
  );
};
