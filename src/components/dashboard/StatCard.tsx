import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface StatCardProps {
  label: string;
  value: number | string;
  icon: ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  variant = 'default',
}: StatCardProps) {
  const variants = {
    default: 'bg-brand-blue/10 text-primary ring-1 ring-brand-blue/25 dark:bg-brand-blue/20 dark:ring-brand-blue/30',
    success: 'bg-success/10 text-success ring-1 ring-success/20',
    warning: 'bg-warning/10 text-warning ring-1 ring-warning/20',
    danger: 'bg-danger-soft text-danger ring-1 ring-danger/20',
  };

  return (
    <div className="group rounded-xl border border-border bg-surface p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-blue/50 hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">{value}</p>
          {trend && (
            <p
              className={cn(
                'mt-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                trend.isPositive
                  ? 'bg-success/10 text-success'
                  : 'bg-danger-soft text-danger'
              )}
            >
              <span>{trend.isPositive ? '↑ +' : '↓ -'}</span>
              <span className="tabular-nums">{Math.abs(trend.value)}%</span>
              <span className="font-normal text-muted-foreground">vs mois dernier</span>
            </p>
          )}
        </div>

        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
            variants[variant]
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}