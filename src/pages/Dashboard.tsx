import React, { useState } from 'react';
import {
  FileText,
  FileDiff,
  Braces,
  ArrowRight,
  Clock,
  Trash2,
  Edit2,
  Check,
  X,
  ShieldCheck,
  WifiOff,
  Zap,
  Download,
  Monitor,
} from 'lucide-react';
import { Card, Badge } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useApp } from '@/context/AppContext';
import type { ActiveRoute, ComparisonHistoryItem } from '@/types/diff';
import { formatRelativeTime, isElectronEnv } from '@/lib/utils';
import { WIN_INSTALLER_URL, WIN_PORTABLE_URL } from '@/components/DownloadWindowsModal';

interface DashboardProps {
  onNavigate: (route: ActiveRoute) => void;
  onReopenHistory: (item: ComparisonHistoryItem) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onReopenHistory }) => {
  const { history, renameHistory, removeHistory, clearHistory } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const cards = [
    {
      id: 'text' as ActiveRoute,
      title: 'Text Comparison',
      description:
        'Compare plain text, logs, or source code side-by-side or unified with line, word, and character-level highlighting.',
      icon: FileText,
      accent: 'text-sky-600 dark:text-sky-400 bg-sky-500/10',
      badge: 'Monaco Powered',
    },
    {
      id: 'file' as ActiveRoute,
      title: 'File Comparison',
      description:
        'Drag & drop or browse local files (TS, JS, Python, PHP, YAML, CSV, MD, and more) with async large-file diffing.',
      icon: FileDiff,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
      badge: '20+ Formats',
    },
    {
      id: 'json' as ActiveRoute,
      title: 'JSON Comparison',
      description:
        'Deep structural JSON diff with JSON path reporting, key sorting, validation, formatting, and node collapse.',
      icon: Braces,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
      badge: 'Path Tree',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Hero */}
      <section className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
          <WifiOff className="w-3.5 h-3.5 text-emerald-500" />
          <span>100% Local &amp; Offline Processing</span>
          <span className="text-[var(--border-strong)]">&bull;</span>
          <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
          <span>Zero Data Leaves Your Device</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
          Compare Text, Code &amp; Files
        </h1>
        <p className="text-base text-[var(--text-secondary)] max-w-2xl">
          Instantly identify differences between two versions of your content.
        </p>
      </section>

      {/* Main Comparison Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5" aria-label="Comparison tools">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.id}
              className="group relative flex flex-col justify-between p-5 transition-all hover:border-sky-500/50 hover:shadow-md cursor-pointer"
              onClick={() => onNavigate(card.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate(card.id);
                }
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${card.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <Badge>{card.badge}</Badge>
                </div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">{card.title}</h2>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{card.description}</p>
              </div>
              <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 group-hover:translate-x-0.5 transition-transform">
                <span>Open {card.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Card>
          );
        })}
      </section>

      {/* Quick Highlights */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
          <Zap className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Web Worker diffing keeps large file comparisons responsive</span>
        </div>
        <div className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
          <FileText className="w-4 h-4 text-sky-500 shrink-0" />
          <span>Export to Unified Diff, HTML, JSON, or TXT reports</span>
        </div>
        <div className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5">
          <Clock className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Optional local IndexedDB history — never synced externally</span>
        </div>
      </section>

      {/* Windows Desktop Download Banner (Web App only) */}
      {!isElectronEnv() && (
        <Card className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-sky-500/30 bg-sky-500/5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
              <Monitor className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                DiffMaster for Windows Desktop
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Work completely offline with native Windows file dialogs and desktop integration (Windows 10 &amp; 11).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={WIN_INSTALLER_URL}
              download="DiffMaster-Setup.exe"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:opacity-90 transition-opacity"
            >
              <Download className="w-3.5 h-3.5" />
              Download Installer (.exe)
            </a>
            <a
              href={WIN_PORTABLE_URL}
              download="DiffMaster-Portable.exe"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Portable (.exe)
            </a>
          </div>
        </Card>
      )}

      {/* Recent Comparisons */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--text-muted)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Recent Comparisons</h2>
            <Badge>{history.length}</Badge>
          </div>
          {history.length > 0 && (
            <Button variant="ghost" size="xs" onClick={() => setConfirmClearAll(true)}>
              <Trash2 className="w-3.5 h-3.5" />
              Clear History
            </Button>
          )}
        </div>

        {history.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              No saved comparisons yet. Run a comparison and click &ldquo;Save to History&rdquo; to see it here.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {history.slice(0, 8).map((item) => (
              <Card key={item.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  {editingId === item.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editTitle.trim()) {
                            void renameHistory(item.id, editTitle.trim());
                            setEditingId(null);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        className="w-full rounded border border-[var(--border-strong)] bg-[var(--bg-surface-muted)] px-2 py-0.5 text-xs"
                        autoFocus
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => {
                          if (editTitle.trim()) void renameHistory(item.id, editTitle.trim());
                          setEditingId(null);
                        }}
                        aria-label="Save title"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel rename"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Badge variant="info" className="uppercase text-[10px]">
                        {item.type}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onReopenHistory(item)}
                        className="truncate text-sm font-medium text-[var(--text-primary)] hover:text-sky-500 cursor-pointer text-left"
                      >
                        {item.title}
                      </button>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="truncate max-w-[140px]">{item.originalName}</span>
                    <span>vs</span>
                    <span className="truncate max-w-[140px]">{item.modifiedName}</span>
                    <span>&bull;</span>
                    <span>{formatRelativeTime(item.timestamp)}</span>
                    <span className="text-emerald-600 dark:text-emerald-400">+{item.stats.additions}</span>
                    <span className="text-red-600 dark:text-red-400">-{item.stats.deletions}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="default" size="xs" onClick={() => onReopenHistory(item)}>
                    Open
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditTitle(item.title);
                    }}
                    aria-label="Rename history item"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => setPendingDeleteId(item.id)}
                    aria-label="Delete history item"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={confirmClearAll}
        title="Clear All Comparison History?"
        description="This will permanently remove all saved comparisons from your local IndexedDB storage. This action cannot be undone."
        confirmLabel="Clear All"
        onConfirm={() => {
          void clearHistory();
          setConfirmClearAll(false);
        }}
        onCancel={() => setConfirmClearAll(false)}
      />

      <ConfirmModal
        open={pendingDeleteId !== null}
        title="Delete Comparison?"
        description="Remove this saved comparison from your local history?"
        confirmLabel="Delete"
        onConfirm={() => {
          if (pendingDeleteId) void removeHistory(pendingDeleteId);
          setPendingDeleteId(null);
        }}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
};
