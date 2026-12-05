import React from 'react';
import { Download, Monitor, Package, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Primitives';

interface DownloadWindowsModalProps {
  open: boolean;
  onClose: () => void;
}

export const WIN_INSTALLER_URL =
  import.meta.env.VITE_WIN_INSTALLER_URL || './downloads/DiffMaster-Setup.exe';
export const WIN_PORTABLE_URL =
  import.meta.env.VITE_WIN_PORTABLE_URL || './downloads/DiffMaster-Portable.exe';

export const DownloadWindowsModal: React.FC<DownloadWindowsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-download-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <h2 id="win-download-title" className="text-base font-bold text-[var(--text-primary)]">
                Download DiffMaster for Windows
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Windows 10 &amp; Windows 11 (64-bit) &bull; 100% Offline
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close download dialog">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Windows Installer
                </span>
                <Badge variant="info">Recommended</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                <code>DiffMaster-Setup.exe</code> &mdash; Choose install folder, desktop &amp; Start menu shortcuts, uninstaller.
              </p>
            </div>
            <a
              href={WIN_INSTALLER_URL}
              download="DiffMaster-Setup.exe"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:opacity-90 transition-opacity"
            >
              <Download className="w-3.5 h-3.5" />
              Setup (.exe)
            </a>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[var(--text-secondary)]" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Portable Edition
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                <code>DiffMaster-Portable.exe</code> &mdash; Standalone executable. Run anywhere without installation.
              </p>
            </div>
            <a
              href={WIN_PORTABLE_URL}
              download="DiffMaster-Portable.exe"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Portable (.exe)
            </a>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-[11px] text-[var(--text-muted)]">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>
            Includes native Windows file dialogs, local IndexedDB history, and full offline Monaco editor support.
          </span>
        </div>
      </div>
    </div>
  );
};
