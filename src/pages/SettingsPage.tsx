import React, { useState } from 'react';
import { RotateCcw, Trash2, Sun, Moon, Monitor } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Primitives';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useApp } from '@/context/AppContext';
import { isReadableFontColor } from '@/lib/utils';
import type { DiffLevel, DiffViewMode, ThemeMode } from '@/types/diff';

export const SettingsPage: React.FC = () => {
  const { settings, resolvedTheme, updateSettings, resetSettings, clearHistory, history } = useApp();
  const [colorWarning, setColorWarning] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Preferences are stored locally on your device.
          </p>
        </div>
        <Button variant="default" size="sm" onClick={() => setConfirmReset(true)}>
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </Button>
      </div>

      {/* Appearance */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2">
          Appearance
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Theme</div>
            <div className="text-xs text-[var(--text-muted)]">Choose light, dark, or match your OS</div>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'System', icon: Monitor },
              ] as { id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateSettings({ theme: t.id })}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    settings.theme === t.id
                      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Font Color</div>
            <div className="text-xs text-[var(--text-muted)]">
              Customize primary text &amp; editor foreground color
            </div>
            {colorWarning && (
              <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                {colorWarning}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'Pure White', value: '#ffffff' },
              { label: 'Soft Gray', value: '#e5e5e5' },
              { label: 'Sky', value: '#38bdf8' },
              { label: 'Emerald', value: '#4ade80' },
              { label: 'Amber', value: '#fbbf24' },
              { label: 'Slate Dark', value: '#0f172a' },
            ].map((swatch) => {
              const allowed = isReadableFontColor(swatch.value, resolvedTheme);
              return (
                <button
                  key={swatch.value}
                  type="button"
                  disabled={!allowed}
                  data-tooltip={
                    allowed
                      ? swatch.label
                      : `${swatch.label} is disabled in ${resolvedTheme} mode for readability`
                  }
                  aria-label={`Set font color to ${swatch.label}`}
                  onClick={() => {
                    setColorWarning(null);
                    updateSettings({ fontColor: swatch.value });
                  }}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    !allowed
                      ? 'opacity-25 cursor-not-allowed border-[var(--border-subtle)]'
                      : settings.fontColor.toLowerCase() === swatch.value
                      ? 'scale-110 ring-2 ring-sky-500 border-white cursor-pointer'
                      : 'border-[var(--border-strong)] hover:scale-105 cursor-pointer'
                  }`}
                  style={{ backgroundColor: swatch.value }}
                />
              );
            })}

            <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-1 text-xs cursor-pointer">
              <input
                type="color"
                value={
                  settings.fontColor !== 'auto' && isReadableFontColor(settings.fontColor, resolvedTheme)
                    ? settings.fontColor
                    : resolvedTheme === 'dark'
                    ? '#ffffff'
                    : '#0f172a'
                }
                onChange={(e) => {
                  const picked = e.target.value;
                  if (!isReadableFontColor(picked, resolvedTheme)) {
                    setColorWarning(
                      resolvedTheme === 'dark'
                        ? 'Dark/black font colors are disabled in dark mode.'
                        : 'Light/white font colors are disabled in light mode.'
                    );
                    return;
                  }
                  setColorWarning(null);
                  updateSettings({ fontColor: picked });
                }}
                aria-label="Custom font color picker"
                className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                {settings.fontColor === 'auto' || !isReadableFontColor(settings.fontColor, resolvedTheme)
                  ? 'Auto'
                  : settings.fontColor.toUpperCase()}
              </span>
            </label>

            {settings.fontColor !== 'auto' && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setColorWarning(null);
                  updateSettings({ fontColor: 'auto' });
                }}
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Editor Font Size (px)</span>
            <input
              type="number"
              min={10}
              max={24}
              value={settings.editorFontSize}
              onChange={(e) => updateSettings({ editorFontSize: Number(e.target.value) || 13 })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Editor Font Family</span>
            <select
              value={settings.editorFontFamily}
              onChange={(e) => updateSettings({ editorFontFamily: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
            >
              <option value="JetBrains Mono, Fira Code, Consolas, monospace">JetBrains Mono / Consolas</option>
              <option value="Fira Code, Consolas, monospace">Fira Code</option>
              <option value="Consolas, Monaco, monospace">Consolas</option>
              <option value="monospace">System Monospace</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Tab Size</span>
            <select
              value={settings.tabSize}
              onChange={(e) => updateSettings({ tabSize: Number(e.target.value) })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
              <option value={8}>8 spaces</option>
            </select>
          </label>
        </div>
      </Card>

      {/* Comparison */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2">
          Comparison Defaults
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Default View Mode</span>
            <select
              value={settings.defaultViewMode}
              onChange={(e) => updateSettings({ defaultViewMode: e.target.value as DiffViewMode })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
            >
              <option value="side-by-side">Side-by-Side</option>
              <option value="unified">Unified Inline</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Default Comparison Level</span>
            <select
              value={settings.defaultDiffLevel}
              onChange={(e) => updateSettings({ defaultDiffLevel: e.target.value as DiffLevel })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
            >
              <option value="line">Line-level</option>
              <option value="word">Word-level</option>
              <option value="char">Character-level</option>
            </select>
          </label>
        </div>
        <div className="pt-1">
          <Switch
            id="setting-auto-compare"
            checked={settings.autoCompare}
            onCheckedChange={(v) => updateSettings({ autoCompare: v })}
            label="Enable Auto-Compare by default"
          />
        </div>
      </Card>

      {/* History */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2">
          Comparison History
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Switch
            id="setting-history-enabled"
            checked={settings.historyEnabled}
            onCheckedChange={(v) => updateSettings({ historyEnabled: v })}
            label="Enable local IndexedDB comparison history"
          />
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmClearHistory(true)}
            disabled={history.length === 0}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All History ({history.length})
          </Button>
        </div>
      </Card>

      {/* Desktop */}
      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2">
          Desktop (Electron)
        </h2>
        <div className="space-y-3">
          <Switch
            id="setting-native-dialogs"
            checked={settings.useNativeDialogs}
            onCheckedChange={(v) => updateSettings({ useNativeDialogs: v })}
            label="Open and save files using native Windows dialogs"
          />
          <br />
          <Switch
            id="setting-remember-window"
            checked={settings.rememberWindowSize}
            onCheckedChange={(v) => updateSettings({ rememberWindowSize: v })}
            label="Remember window size and position"
          />
        </div>
      </Card>

      <ConfirmModal
        open={confirmReset}
        title="Reset All Settings to Defaults?"
        description="Your theme, font color, editor font size, and comparison defaults will be restored to factory settings."
        confirmLabel="Reset Defaults"
        onConfirm={() => {
          resetSettings();
          setColorWarning(null);
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmModal
        open={confirmClearHistory}
        title="Clear All Comparison History?"
        description={`This will permanently delete all ${history.length} saved comparisons from local IndexedDB storage.`}
        confirmLabel="Clear History"
        onConfirm={() => {
          void clearHistory();
          setConfirmClearHistory(false);
        }}
        onCancel={() => setConfirmClearHistory(false)}
      />
    </div>
  );
};
