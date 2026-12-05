import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { DiffLevel, DiffOptions } from '@/types/diff';
import { cn } from '@/lib/utils';

interface DiffOptionsBarProps {
  options: DiffOptions;
  onChange: (patch: Partial<DiffOptions>) => void;
  open: boolean;
  onToggleOpen: () => void;
}

const OPTION_TOGGLES: { key: keyof Omit<DiffOptions, 'level'>; label: string }[] = [
  { key: 'ignoreCase', label: 'Ignore case' },
  { key: 'ignoreWhitespace', label: 'Ignore all whitespace' },
  { key: 'ignoreBlankLines', label: 'Ignore blank lines' },
  { key: 'ignoreLineEndings', label: 'Ignore line endings (CRLF/LF)' },
  { key: 'ignoreTrailingSpaces', label: 'Ignore trailing spaces' },
  { key: 'ignoreLeadingSpaces', label: 'Ignore leading spaces' },
  { key: 'trimWhitespace', label: 'Trim whitespace' },
  { key: 'showUnchangedLines', label: 'Show unchanged lines' },
];

export const DiffOptionsBar: React.FC<DiffOptionsBarProps> = ({
  options,
  onChange,
  open,
  onToggleOpen,
}) => {
  const activeCount = Object.entries(options).filter(([k, v]) => {
    if (k === 'level') return false;
    if (k === 'showUnchangedLines') return v === false;
    if (k === 'ignoreLineEndings') return v === true;
    return v === true;
  }).length;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onToggleOpen}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
        aria-expanded={open}
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Options</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-sky-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-3 pb-2.5 border-b border-[var(--border-subtle)]">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Granularity:</span>
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5">
              {(['line', 'word', 'char'] as DiffLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChange({ level: lvl })}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer',
                    options.level === lvl
                      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {OPTION_TOGGLES.map((item) => (
              <label
                key={item.key}
                className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={Boolean(options[item.key])}
                  onChange={(e) => onChange({ [item.key]: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-sky-600"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
