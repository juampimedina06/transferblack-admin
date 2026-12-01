import React from 'react';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  isLoading?: boolean;
  badge?: React.ReactNode;
  footer?: React.ReactNode;
}

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, isLoading, badge, footer }) => {
  return (
    <div className="tb-admin-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-colors">
      <h3 className="text-[11px] font-bold text-ash-muted dark:text-ash uppercase tracking-[0.14em] mb-1.5">
        {label}
      </h3>
      
      {isLoading ? (
        <div className="h-8 w-24 bg-charcoal/10 dark:bg-mineral-field animate-pulse rounded-lg my-0.5" />
      ) : (
        <p className="font-display text-2xl sm:text-3xl font-bold text-obsidian dark:text-platinum my-0.5 tracking-tight">
          {value}
        </p>
      )}

      {(footer || badge) && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs">
          {footer || badge}
        </div>
      )}
    </div>
  );
};
