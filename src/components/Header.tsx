import React, { useState } from 'react';
import {
  Home,
  FileText,
  FileDiff,
  Braces,
  Settings,
  HelpCircle,
  Sun,
  Moon,
  Monitor,
  Download,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { DownloadWindowsModal } from '@/components/DownloadWindowsModal';
import { useApp } from '@/context/AppContext';
import type { ActiveRoute } from '@/types/diff';
import { cn, isElectronEnv } from '@/lib/utils';

interface HeaderProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
}

const NAV_ITEMS: { id: ActiveRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'text', label: 'Text Compare', icon: FileText },
  { id: 'file', label: 'File Compare', icon: FileDiff },
  { id: 'json', label: 'JSON Compare', icon: Braces },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help', icon: HelpCircle },
];

export const Header: React.FC<HeaderProps> = ({ activeRoute, onNavigate }) => {
  const { resolvedTheme, toggleTheme, settings } = useApp();
  const inElectron = isElectronEnv();
  const [downloadOpen, setDownloadOpen] = useState(false);

  return (
    <>
    <header
      className={cn(
        'sticky z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm',
        inElectron ? 'top-[34px]' : 'top-0'
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-sky-500 rounded-lg cursor-pointer"
          aria-label="DiffMaster Home"
        >
          <Logo size="sm" />
        </button>

        <nav className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto py-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                  isActive
                    ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                )}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {inElectron ? (
            <span className="hidden lg:inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              <Monitor className="w-3 h-3" />
              Desktop
            </span>
          ) : (
            <Button
              variant="primary"
              size="xs"
              onClick={() => setDownloadOpen(true)}
              data-tooltip="Download DiffMaster for Windows (.exe)"
              data-tooltip-pos="bottom"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Windows App</span>
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            data-tooltip={`Theme: ${settings.theme} (${resolvedTheme})`}
            data-tooltip-pos="bottom"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </div>
    </header>
    {!inElectron && (
      <DownloadWindowsModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    )}
    </>
  );
};
