import React, { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center font-semibold transition-all duration-200 select-none cursor-pointer disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne-gold/50 focus-visible:ring-offset-1',
  {
    variants: {
      variant: {
        primary:
          'tb-btn-electrum text-obsidian font-bold',
        secondary:
          'tb-btn-rhodium hover:border-champagne-gold/60',
        gold:
          'tb-btn-electrum text-obsidian font-bold',
        danger:
          'bg-red-600 hover:bg-red-700 text-white dark:bg-danger-mineral dark:border dark:border-red-400/55 dark:text-red-300 dark:hover:brightness-110 shadow-2xs',
        dangerOutline:
          'bg-white hover:bg-red-50 text-red-600 border border-red-200 dark:bg-danger-mineral/60 dark:border-red-400/40 dark:hover:bg-danger-mineral dark:text-red-300',
        success:
          'bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-mineral dark:border dark:border-emerald-400/50 dark:text-emerald-300 dark:hover:brightness-110 shadow-2xs',
        successOutline:
          'bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-mineral/60 dark:border-emerald-400/40 dark:hover:bg-emerald-mineral dark:text-emerald-300',
        warning:
          'bg-amber-600 hover:bg-amber-700 text-white dark:bg-warning-mineral dark:border dark:border-amber-400/50 dark:text-amber-300 dark:hover:brightness-110 shadow-2xs',
        warningOutline:
          'bg-white hover:bg-amber-50 text-amber-700 border border-amber-200 dark:bg-warning-mineral/60 dark:border-amber-400/40 dark:hover:bg-warning-mineral dark:text-amber-300',
        ghost:
          'bg-transparent hover:bg-charcoal/5 text-obsidian/80 dark:hover:bg-mineral-field dark:text-ash hover:text-obsidian dark:hover:text-platinum',
      },
      size: {
        sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5',
        md: 'text-[13px] px-4 py-2.5 rounded-xl gap-2',
        lg: 'text-sm px-5 py-3 rounded-full gap-2.5 font-bold',
        icon: 'w-8 h-8 p-0 rounded-lg flex items-center justify-center',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      isLoading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(buttonVariants({ variant, size, fullWidth }), className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
