'use client';

import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-[var(--text-tertiary)]">
            {title}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-3xl font-semibold text-[var(--text-primary)]">
              {value}
            </p>
            {trend && (
              <div
                className={cn(
                  'flex items-center text-sm font-medium',
                  trend.isPositive
                    ? 'text-green-600'
                    : 'text-red-600'
                )}
              >
                {trend.isPositive ? (
                  <TrendingUp className="mr-1 h-4 w-4" />
                ) : (
                  <TrendingDown className="mr-1 h-4 w-4" />
                )}
                {Math.abs(trend.value)}%
              </div>
            )}
          </div>
        </div>
        <div className="rounded-full bg-[var(--bg-surface-raised)] p-3">
          <Icon className="h-6 w-6 text-[var(--text-secondary)]" />
        </div>
      </div>
    </div>
  );
}
