import React, { useState, useCallback, useEffect } from 'react';
import {
  Upload,
  FileCode2,
  X,
  Play,
  Trash2,
  AlertTriangle,
  Loader2,
  BookmarkPlus,
  Check,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, Badge } from '@/components/ui/Primitives';
import { StatsBar } from '@/components/StatsBar';
import { DiffViewer } from '@/components/DiffViewer';
import { DiffOptionsBar } from '@/components/DiffOptionsBar';
import { ExportMenu } from '@/components/ExportMenu';
import { useApp } from '@/context/AppContext';
import { computeTextDiffAsync } from '@/engine/asyncDiff';
import { DEFAULT_DIFF_OPTIONS } from '@/engine/textDiff';
import {
  isSupportedExtension,
  openFileUnified,
  readBrowserFile,
  SUPPORTED_EXTENSIONS,
} from '@/services/fileService';
import { formatBytes } from '@/lib/utils';
import type { DiffOptions, DiffViewMode, LoadedFile, TextDiffResult } from '@/types/diff';

interface FileCompareProps {
  initialOriginalFile?: LoadedFile | null;
  initialModifiedFile?: LoadedFile | null;
}

export const FileCompare: React.FC<FileCompareProps> = ({
  initialOriginalFile = null,
  initialModifiedFile = null,
}) => {
  const { settings, saveToHistory } = useApp();

  const [leftFile, setLeftFile] = useState<LoadedFile | null>(initialOriginalFile);
  const [rightFile, setRightFile] = useState<LoadedFile | null>(initialModifiedFile);
  const [leftDragOver, setLeftDragOver] = useState(false);
  const [rightDragOver, setRightDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<DiffViewMode>(settings.defaultViewMode);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [options, setOptions] = useState<DiffOptions>({
    ...DEFAULT_DIFF_OPTIONS,
    ...settings.defaultOptions,
    level: settings.defaultDiffLevel,
  });

  const [diffResult, setDiffResult] = useState<TextDiffResult | null>(null);
  const [isComparing, setIsComparing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const runCompare = useCallback(async () => {
    if (!leftFile || !rightFile) return;
    setIsComparing(true);
    setErrorMsg(null);
    try {
      const res = await computeTextDiffAsync(
        leftFile.content,
        rightFile.content,
        options,
        leftFile.name,
        rightFile.name
      );
      setDiffResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to compare files');
    } finally {
      setIsComparing(false);
    }
  }, [leftFile, rightFile, options]);

  useEffect(() => {
    if (leftFile && rightFile) {
      void runCompare();
    } else {
      setDiffResult(null);
    }
  }, [leftFile, rightFile, runCompare]);

  const handleBrowse = async (side: 'left' | 'right') => {
    setErrorMsg(null);
    const loaded = await openFileUnified(settings.useNativeDialogs);
    if (!loaded) return;
    if (!isSupportedExtension(loaded.name)) {
      setErrorMsg(`Unsupported file type: ${loaded.name}. Supported types: ${SUPPORTED_EXTENSIONS.join(', ')}`);
      return;
    }
    if (side === 'left') setLeftFile(loaded);
    else setRightFile(loaded);
  };

  const handleDrop = async (e: React.DragEvent, side: 'left' | 'right') => {
    e.preventDefault();
    if (side === 'left') setLeftDragOver(false);
    else setRightDragOver(false);
    setErrorMsg(null);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!isSupportedExtension(file.name)) {
      setErrorMsg(`Unsupported file type: ${file.name}.`);
      return;
    }
    try {
      const loaded = await readBrowserFile(file);
      if (side === 'left') setLeftFile(loaded);
      else setRightFile(loaded);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to read dropped file');
    }
  };

  const handleClearBoth = () => {
    setLeftFile(null);
    setRightFile(null);
    setDiffResult(null);
    setErrorMsg(null);
  };

  const handleSaveHistory = async () => {
    if (!diffResult || !leftFile || !rightFile) return;
    await saveToHistory({
      title: `${leftFile.name} vs ${rightFile.name}`,
      type: 'file',
      originalName: leftFile.name,
      modifiedName: rightFile.name,
      originalContent: leftFile.content,
      modifiedContent: rightFile.content,
      stats: diffResult.stats,
      language: leftFile.language,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const renderDropZone = (
    side: 'left' | 'right',
    file: LoadedFile | null,
    isDragOver: boolean,
    setDragOver: (v: boolean) => void
  ) => {
    const label = side === 'left' ? 'Original File' : 'Modified File';
    return (
      <Card
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => void handleDrop(e, side)}
        className={`p-5 transition-colors ${
          isDragOver ? 'border-sky-500 bg-sky-500/8' : ''
        }`}
      >
        {!file ? (
          <div className="flex flex-col items-center justify-center py-6 text-center space-y-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{label}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Drag &amp; drop a file here, or click to browse
              </p>
            </div>
            <Button variant="default" size="sm" onClick={() => void handleBrowse(side)}>
              Browse File
            </Button>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <FileCode2 className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-medium text-[var(--text-muted)]">{label}</div>
                <div className="truncate text-sm font-semibold text-[var(--text-primary)]">{file.name}</div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <Badge>{formatBytes(file.size)}</Badge>
                  <Badge variant="info">{file.extension.toUpperCase() || 'TXT'}</Badge>
                  <Badge>{file.language}</Badge>
                  {file.size === 0 && <Badge variant="modified">Empty File</Badge>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void handleBrowse(side)}
                data-tooltip="Replace file"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Replace
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => (side === 'left' ? setLeftFile(null) : setRightFile(null))}
                aria-label={`Remove ${label}`}
              >
                <X className="w-3.5 h-3.5 text-red-500" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xs">
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => void runCompare()}
            disabled={!leftFile || !rightFile || isComparing}
          >
            {isComparing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>Compare Files</span>
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleClearBoth}
            disabled={!leftFile && !rightFile}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Both</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {settings.historyEnabled && diffResult && (
            <Button variant="default" size="sm" onClick={() => void handleSaveHistory()}>
              {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              <span>{savedNotice ? 'Saved' : 'Save History'}</span>
            </Button>
          )}
          <ExportMenu
            result={diffResult}
            originalText={leftFile?.content ?? ''}
            modifiedText={rightFile?.content ?? ''}
            originalFilename={leftFile?.name ?? 'original.txt'}
            modifiedFilename={rightFile?.name ?? 'modified.txt'}
          />
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderDropZone('left', leftFile, leftDragOver, setLeftDragOver)}
        {renderDropZone('right', rightFile, rightDragOver, setRightDragOver)}
      </div>

      <DiffOptionsBar
        options={options}
        onChange={(patch) => setOptions((prev) => ({ ...prev, ...patch }))}
        open={optionsOpen}
        onToggleOpen={() => setOptionsOpen((o) => !o)}
      />

      {isComparing && (
        <Card className="p-8 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
          <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
          <span>Processing file comparison...</span>
        </Card>
      )}

      {!isComparing && diffResult && leftFile && rightFile && (
        <div className="space-y-3">
          <StatsBar stats={diffResult.stats} />
          <DiffViewer
            result={diffResult}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            originalLabel={leftFile.name}
            modifiedLabel={rightFile.name}
            fontSize={settings.editorFontSize}
          />
        </div>
      )}
    </div>
  );
};
