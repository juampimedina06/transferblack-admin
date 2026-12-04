import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 font-semibold whitespace-nowrap select-none transition-colors',
  {
    variants: {
      variant: {
        default: 'text-gray-600 dark:text-gray-400',
        success: 'text-emerald-700 dark:text-emerald-400',
        danger: 'text-red-600 dark:text-red-400',
        warning: 'text-amber-700 dark:text-amber-400',
        info: 'text-sky-700 dark:text-sky-400',
        purple: 'text-violet-700 dark:text-violet-400',
        gold: 'text-[#8A6A1E] dark:text-champagne-gold',
      },
      size: {
        sm: 'text-[11px]',
        md: 'text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  },
);

const DOT_COLOR: Record<string, string> = {
  success: 'bg-emerald-500 dark:bg-emerald-400',
  danger: 'bg-red-500 dark:bg-red-400',
  warning: 'bg-amber-500 dark:bg-amber-400',
  info: 'bg-sky-500 dark:bg-sky-400',
  purple: 'bg-violet-500 dark:bg-violet-400',
  gold: 'bg-champagne-gold',
  default: 'bg-gray-400 dark:bg-gray-500',
};

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size,
  dot = true,
  children,
  ...props
}) => {
  const dotColor = DOT_COLOR[variant ?? 'default'] ?? DOT_COLOR.default;

  return (
    <span className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', dotColor)} />}
      {children}
    </span>
  );
};
