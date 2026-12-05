import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Play,
  ArrowLeftRight,
  Trash2,
  Upload,
  BookmarkPlus,
  Loader2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Primitives';
import { CodeEditorPanel } from '@/components/CodeEditorPanel';
import { DiffViewer } from '@/components/DiffViewer';
import { StatsBar } from '@/components/StatsBar';
import { DiffOptionsBar } from '@/components/DiffOptionsBar';
import { ExportMenu } from '@/components/ExportMenu';
import { useApp } from '@/context/AppContext';
import { computeTextDiffAsync } from '@/engine/asyncDiff';
import { DEFAULT_DIFF_OPTIONS } from '@/engine/textDiff';
import { openFileUnified, saveFileUnified } from '@/services/fileService';
import type { DiffOptions, DiffViewMode, TextDiffResult } from '@/types/diff';

interface TextCompareProps {
  initialOriginal?: string;
  initialModified?: string;
  initialLanguage?: string;
  initialOriginalName?: string;
  initialModifiedName?: string;
}

export const TextCompare: React.FC<TextCompareProps> = ({
  initialOriginal,
  initialModified,
  initialLanguage = 'plaintext',
  initialOriginalName = 'Original Text',
  initialModifiedName = 'Modified Text',
}) => {
  const { settings, saveToHistory } = useApp();

  const [originalText, setOriginalText] = useState(initialOriginal ?? '');
  const [modifiedText, setModifiedText] = useState(initialModified ?? '');
  const [originalName, setOriginalName] = useState(initialOriginalName);
  const [modifiedName, setModifiedName] = useState(initialModifiedName);
  const [language, setLanguage] = useState(initialLanguage);

  const [viewMode, setViewMode] = useState<DiffViewMode>(settings.defaultViewMode);
  const [autoCompare, setAutoCompare] = useState<boolean>(settings.autoCompare);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [options, setOptions] = useState<DiffOptions>({
    ...DEFAULT_DIFF_OPTIONS,
    ...settings.defaultOptions,
    level: settings.defaultDiffLevel,
  });

  const [diffResult, setDiffResult] = useState<TextDiffResult | null>(null);
  const [isComputing, setIsComputing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navSignal, setNavSignal] = useState<{ direction: 'prev' | 'next'; seq: number } | null>(null);

  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (initialOriginal !== undefined) setOriginalText(initialOriginal);
    if (initialModified !== undefined) setModifiedText(initialModified);
    if (initialLanguage) setLanguage(initialLanguage);
    if (initialOriginalName) setOriginalName(initialOriginalName);
    if (initialModifiedName) setModifiedName(initialModifiedName);
  }, [initialOriginal, initialModified, initialLanguage, initialOriginalName, initialModifiedName]);

  const runCompare = useCallback(async () => {
    setIsComputing(true);
    try {
      const res = await computeTextDiffAsync(
        originalText,
        modifiedText,
        options,
        originalName,
        modifiedName
      );
      setDiffResult(res);
    } finally {
      setIsComputing(false);
    }
  }, [originalText, modifiedText, options, originalName, modifiedName]);

  useEffect(() => {
    if (!autoCompare) return;
    if (!originalText && !modifiedText) {
      setDiffResult(null);
      return;
    }
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void runCompare();
    }, 220);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [autoCompare, runCompare]);

  const handleSwap = useCallback(() => {
    setOriginalText(modifiedText);
    setModifiedText(originalText);
    setOriginalName(modifiedName);
    setModifiedName(originalName);
  }, [originalText, modifiedText, originalName, modifiedName]);

  const handleClearAll = useCallback(() => {
    setOriginalText('');
    setModifiedText('');
    setOriginalName('Original Text');
    setModifiedName('Modified Text');
  }, []);

  // Keyboard shortcuts: Ctrl+Enter Compare, Ctrl+Shift+S Swap, Ctrl+Shift+C Clear, Ctrl+F Search, Alt+Up/Down Nav
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        void runCompare();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSwap();
      } else if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleClearAll();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        setNavSignal((s) => ({ direction: 'prev', seq: (s?.seq ?? 0) + 1 }));
      } else if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault();
        setNavSignal((s) => ({ direction: 'next', seq: (s?.seq ?? 0) + 1 }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [runCompare, handleSwap, handleClearAll]);

  const handleUploadOriginal = async () => {
    const file = await openFileUnified(settings.useNativeDialogs);
    if (file) {
      setOriginalText(file.content);
      setOriginalName(file.name);
      if (file.language !== 'plaintext') setLanguage(file.language);
    }
  };

  const handleUploadModified = async () => {
    const file = await openFileUnified(settings.useNativeDialogs);
    if (file) {
      setModifiedText(file.content);
      setModifiedName(file.name);
      if (file.language !== 'plaintext') setLanguage(file.language);
    }
  };

  const handleSaveHistory = async () => {
    if (!diffResult) return;
    await saveToHistory({
      title: `${originalName} vs ${modifiedName}`,
      type: 'text',
      originalName,
      modifiedName,
      originalContent: originalText,
      modifiedContent: modifiedText,
      stats: diffResult.stats,
      language,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 space-y-4">
      {/* Main Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => void runCompare()} data-tooltip="Compare (Ctrl+Enter)">
            {isComputing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>Compare</span>
          </Button>
          <Button variant="default" size="sm" onClick={handleSwap} data-tooltip="Swap contents (Ctrl+Shift+S)">
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Swap</span>
          </Button>
          <Button variant="default" size="sm" onClick={handleClearAll} data-tooltip="Clear all (Ctrl+Shift+C)">
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </Button>
          <Button variant="default" size="sm" onClick={() => void handleUploadOriginal()}>
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Upload Original</span>
          </Button>
          <Button variant="default" size="sm" onClick={() => void handleUploadModified()}>
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Upload Modified</span>
          </Button>

          <div className="pl-2 border-l border-[var(--border-subtle)]">
            <Switch
              id="auto-compare-toggle"
              checked={autoCompare}
              onCheckedChange={setAutoCompare}
              label="Auto-compare"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Syntax highlighting language"
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]"
          >
            <option value="plaintext">Plain Text</option>
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="json">JSON</option>
            <option value="python">Python</option>
            <option value="php">PHP</option>
            <option value="html">HTML</option>
            <option value="css">CSS</option>
            <option value="sql">SQL</option>
            <option value="yaml">YAML</option>
            <option value="xml">XML</option>
            <option value="markdown">Markdown</option>
            <option value="java">Java</option>
            <option value="go">Go</option>
            <option value="cpp">C++</option>
          </select>

          {settings.historyEnabled && diffResult && (
            <Button variant="default" size="sm" onClick={() => void handleSaveHistory()}>
              {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{savedNotice ? 'Saved' : 'Save History'}</span>
            </Button>
          )}

          <ExportMenu
            result={diffResult}
            originalText={originalText}
            modifiedText={modifiedText}
            originalFilename={originalName}
            modifiedFilename={modifiedName}
          />
        </div>
      </div>

      {/* Options Bar */}
      <DiffOptionsBar
        options={options}
        onChange={(patch) => setOptions((prev) => ({ ...prev, ...patch }))}
        open={optionsOpen}
        onToggleOpen={() => setOptionsOpen((o) => !o)}
      />

      {/* Side-by-Side Editors (Vertical on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditorPanel
          title="Original Text"
          filename={originalName !== 'Original Text' ? originalName : undefined}
          value={originalText}
          onChange={setOriginalText}
          language={language}
          placeholder="Paste or load original text here..."
          onUpload={() => void handleUploadOriginal()}
          onSave={() => void saveFileUnified(originalName || 'original.txt', originalText, 'text/plain', settings.useNativeDialogs)}
        />
        <CodeEditorPanel
          title="Modified Text"
          filename={modifiedName !== 'Modified Text' ? modifiedName : undefined}
          value={modifiedText}
          onChange={setModifiedText}
          language={language}
          placeholder="Paste or load modified text here..."
          onUpload={() => void handleUploadModified()}
          onSave={() => void saveFileUnified(modifiedName || 'modified.txt', modifiedText, 'text/plain', settings.useNativeDialogs)}
        />
      </div>

      {/* Statistics & Diff Viewer */}
      {diffResult && (
        <div className="space-y-3">
          <StatsBar stats={diffResult.stats} />
          <DiffViewer
            result={diffResult}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            originalLabel={originalName}
            modifiedLabel={modifiedName}
            fontSize={settings.editorFontSize}
            searchOpen={searchOpen}
            onSearchOpenChange={setSearchOpen}
            externalNavSignal={navSignal}
          />
        </div>
      )}
    </div>
  );
};
