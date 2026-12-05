import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showTagline = false }) => {
  const iconDim = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="2" y="4" width="14" height="24" rx="3" className="fill-slate-800 dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.5" />
        <line x1="5" y1="10" x2="12" y2="10" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <line x1="5" y1="15" x2="13" y2="15" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="5" y1="20" x2="11" y2="20" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />

        <rect x="20" y="8" width="14" height="24" rx="3" className="fill-slate-800 dark:fill-slate-900 stroke-sky-500" strokeWidth="1.5" />
        <line x1="23" y1="14" x2="30" y2="14" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <line x1="23" y1="19" x2="31" y2="19" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="23" y1="24" x2="29" y2="24" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <div className="flex flex-col leading-none">
        <span className={`font-bold tracking-tight text-[var(--text-primary)] ${textSize}`}>
          Diff<span className="text-sky-600 dark:text-sky-400">Master</span>
        </span>
        {showTagline && (
          <span className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Compare Anything. Find Every Difference.
          </span>
        )}
      </div>
    </div>
  );
};
