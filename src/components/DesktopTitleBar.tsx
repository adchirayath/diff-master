import React, { useState, useEffect, useRef } from 'react';
import type { ActiveRoute } from '@/types/diff';
import { isElectronEnv } from '@/lib/utils';

interface DesktopTitleBarProps {
  onNavigate: (route: ActiveRoute) => void;
}

type MenuKey = 'file' | 'edit' | 'view' | 'help' | null;

interface MenuItem {
  label?: string;
  shortcut?: string;
  divider?: boolean;
  action: () => void;
}

export const DesktopTitleBar: React.FC<DesktopTitleBarProps> = ({ onNavigate }) => {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenu]);

  if (!isElectronEnv()) return null;

  const runAction = (action: string) => {
    setOpenMenu(null);
    void window.electronAPI?.runWindowAction(action);
  };

  const nav = (route: ActiveRoute) => {
    setOpenMenu(null);
    onNavigate(route);
  };

  const menus: Record<Exclude<MenuKey, null>, { label: string; items: MenuItem[] }> = {
    file: {
      label: 'File',
      items: [
        { label: 'Home Dashboard', shortcut: 'Ctrl+1', action: () => nav('home') },
        { label: 'Text Compare', shortcut: 'Ctrl+2', action: () => nav('text') },
        { label: 'File Compare', shortcut: 'Ctrl+3', action: () => nav('file') },
        { label: 'JSON Compare', shortcut: 'Ctrl+4', action: () => nav('json') },
        { divider: true, action: () => {} },
        { label: 'Settings', shortcut: 'Ctrl+,', action: () => nav('settings') },
        { divider: true, action: () => {} },
        { label: 'Exit', shortcut: 'Alt+F4', action: () => runAction('quit') },
      ],
    },
    edit: {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', action: () => runAction('undo') },
        { label: 'Redo', shortcut: 'Ctrl+Y', action: () => runAction('redo') },
        { divider: true, action: () => {} },
        { label: 'Cut', shortcut: 'Ctrl+X', action: () => runAction('cut') },
        { label: 'Copy', shortcut: 'Ctrl+C', action: () => runAction('copy') },
        { label: 'Paste', shortcut: 'Ctrl+V', action: () => runAction('paste') },
        { label: 'Select All', shortcut: 'Ctrl+A', action: () => runAction('select-all') },
      ],
    },
    view: {
      label: 'View',
      items: [
        { label: 'Reload', shortcut: 'Ctrl+R', action: () => runAction('reload') },
        { label: 'Force Reload', shortcut: 'Ctrl+Shift+R', action: () => runAction('force-reload') },
        { divider: true, action: () => {} },
        { label: 'Zoom In', shortcut: 'Ctrl++', action: () => runAction('zoom-in') },
        { label: 'Zoom Out', shortcut: 'Ctrl+-', action: () => runAction('zoom-out') },
        { label: 'Reset Zoom', shortcut: 'Ctrl+0', action: () => runAction('zoom-reset') },
        { divider: true, action: () => {} },
        { label: 'Toggle Full Screen', shortcut: 'F11', action: () => runAction('toggle-fullscreen') },
      ],
    },
    help: {
      label: 'Help',
      items: [
        { label: 'Shortcuts & Documentation', action: () => nav('help') },
        { label: 'About DiffMaster', action: () => nav('help') },
      ],
    },
  };

  return (
    <div
      ref={barRef}
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      className="sticky top-0 z-40 flex h-[34px] items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 pr-[144px] text-xs select-none"
    >
      <div
        className="flex items-center gap-1"
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 36 36"
          fill="none"
          className="mr-1.5 shrink-0"
          aria-hidden="true"
        >
          <rect x="2" y="4" width="14" height="24" rx="3" className="fill-slate-800 stroke-slate-400" strokeWidth="2" />
          <line x1="5" y1="15" x2="13" y2="15" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="20" y="8" width="14" height="24" rx="3" className="fill-slate-800 stroke-sky-500" strokeWidth="2" />
          <line x1="23" y1="19" x2="31" y2="19" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>

        {(Object.keys(menus) as Exclude<MenuKey, null>[]).map((key) => (
          <div key={key} className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((cur) => (cur === key ? null : key))}
              onMouseEnter={() => {
                if (openMenu) setOpenMenu(key);
              }}
              className={`rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                openMenu === key
                  ? 'bg-[var(--bg-surface-muted)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {menus[key].label}
            </button>

            {openMenu === key && (
              <div className="absolute left-0 top-full mt-1 z-50 w-56 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-1 shadow-xl">
                {menus[key].items.map((item, idx) =>
                  item.divider ? (
                    <div key={`div-${idx}`} className="my-1 border-t border-[var(--border-subtle)]" />
                  ) : (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.action}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      <span>{item.label}</span>
                      {item.shortcut && (
                        <span className="text-[10px] text-[var(--text-muted)]">{item.shortcut}</span>
                      )}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <span className="hidden sm:block text-[11px] font-medium text-[var(--text-muted)] truncate">
        DiffMaster
      </span>
    </div>
  );
};
