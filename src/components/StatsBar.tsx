import React from 'react';
import { Plus, Minus, Edit3, CheckCircle2, Percent } from 'lucide-react';
import type { DiffStats } from '@/types/diff';

interface StatsBarProps {
  stats: DiffStats;
}

export const StatsBar: React.FC<StatsBarProps> = ({ stats }) => {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
      aria-label="Comparison statistics"
    >
      <div className="flex items-center justify-between rounded-lg border border-emerald-500/25 bg-emerald-500/8 px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Plus className="w-3.5 h-3.5" />
          <span>Added</span>
        </div>
        <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{stats.additions}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-red-500/25 bg-red-500/8 px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
          <Minus className="w-3.5 h-3.5" />
          <span>Removed</span>
        </div>
        <span className="text-sm font-bold text-red-700 dark:text-red-300">{stats.deletions}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <Edit3 className="w-3.5 h-3.5" />
          <span>Modified</span>
        </div>
        <span className="text-sm font-bold text-amber-700 dark:text-amber-300">{stats.modifications}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Unchanged</span>
        </div>
        <span className="text-sm font-bold text-[var(--text-primary)]">{stats.unchanged}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">Total Changed</span>
        <span className="text-sm font-bold text-[var(--text-primary)]">{stats.totalChanged}</span>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
        <div className="flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
          <Percent className="w-3.5 h-3.5" />
          <span>Changed</span>
        </div>
        <span className="text-sm font-bold text-[var(--text-primary)]">{stats.changePercentage}%</span>
      </div>
    </div>
  );
};
