import React from 'react';
import { Keyboard, FileCode, ShieldCheck, Info } from 'lucide-react';
import { Card, Badge } from '@/components/ui/Primitives';
import { Logo } from '@/components/Logo';
import { SUPPORTED_EXTENSIONS } from '@/services/fileService';

const SHORTCUTS = [
  { keys: 'Ctrl + Enter', desc: 'Run comparison' },
  { keys: 'Ctrl + Shift + S', desc: 'Swap Original & Modified content' },
  { keys: 'Ctrl + Shift + C', desc: 'Clear both editors' },
  { keys: 'Ctrl + F', desc: 'Search within comparison results' },
  { keys: 'Alt + Up', desc: 'Jump to previous difference' },
  { keys: 'Alt + Down', desc: 'Jump to next difference' },
];

export const HelpPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Logo size="lg" showTagline />
        <div className="flex flex-wrap gap-2">
          <Badge variant="info">v1.0.0</Badge>
          <Badge variant="added">100% Offline</Badge>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Keyboard className="w-4 h-4 text-sky-500" />
          <h2>Keyboard Shortcuts</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {SHORTCUTS.map((s) => (
            <div
              key={s.keys}
              className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2"
            >
              <span className="text-[var(--text-secondary)]">{s.desc}</span>
              <kbd className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-code text-[11px] font-semibold text-[var(--text-primary)]">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <FileCode className="w-4 h-4 text-emerald-500" />
          <h2>Supported File Types</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUPPORTED_EXTENSIONS.map((ext) => (
            <Badge key={ext} className="uppercase font-mono-code">
              .{ext}
            </Badge>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <h2>Privacy &amp; Offline Guarantee</h2>
        </div>
        <p className="leading-relaxed">
          All text, code, JSON, and file comparisons are processed 100% locally in your browser or Electron desktop
          application. No files or snippets are ever uploaded to external servers.
        </p>
        <div className="flex items-center gap-1.5 pt-1 text-[var(--text-muted)]">
          <Info className="w-3.5 h-3.5" />
          <span>Built with React, TypeScript, Tailwind CSS, Monaco Editor, jsdiff, and Electron.</span>
        </div>
      </Card>
    </div>
  );
};
