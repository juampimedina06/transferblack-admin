import React from 'react';
import { InfoPopover } from './InfoPopover';
import { KPI_INFO } from '../kpiInfo';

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
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <h3 className="text-[11px] font-bold text-ash-muted dark:text-ash uppercase tracking-[0.14em]">
          {label}
        </h3>
        {KPI_INFO[label] && <InfoPopover title={label} text={KPI_INFO[label]} />}
      </div>
      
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
