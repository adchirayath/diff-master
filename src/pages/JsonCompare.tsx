import React, { useState, useMemo } from 'react';
import {
  Play,
  Wand2,
  Minimize2,
  ArrowDownAZ,
  Copy,
  Check,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  ArrowLeftRight,
  BookmarkPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, Badge } from '@/components/ui/Primitives';
import { CodeEditorPanel } from '@/components/CodeEditorPanel';
import { StatsBar } from '@/components/StatsBar';
import { useApp } from '@/context/AppContext';
import {
  computeJsonDiff,
  DEFAULT_JSON_OPTIONS,
  formatJsonString,
  formatJsonValuePreview,
  minifyJsonString,
  validateJson,
} from '@/engine/jsonDiff';
import { openFileUnified, saveFileUnified } from '@/services/fileService';
import type { JsonDiffNode, JsonDiffOptions } from '@/types/diff';
import { cn } from '@/lib/utils';

interface JsonCompareProps {
  initialOriginal?: string;
  initialModified?: string;
}

const JsonTreeNode: React.FC<{
  node: JsonDiffNode;
  collapsedMap: Record<string, boolean>;
  onToggleCollapse: (path: string) => void;
}> = ({ node, collapsedMap, onToggleCollapse }) => {
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const isCollapsed = Boolean(collapsedMap[node.path]);

  const badgeVariant =
    node.type === 'added'
      ? 'added'
      : node.type === 'removed'
      ? 'removed'
      : node.type === 'modified'
      ? 'modified'
      : 'default';

  return (
    <div className="border-l border-[var(--border-subtle)] pl-3 ml-1.5">
      <div
        className={cn(
          'flex flex-wrap items-center gap-2 rounded-md px-2 py-1 text-xs font-mono-code',
          node.type === 'added' && 'bg-[var(--diff-add-bg)]',
          node.type === 'removed' && 'bg-[var(--diff-del-bg)]',
          node.type === 'modified' && !hasChildren && 'bg-[var(--diff-mod-bg)]'
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggleCollapse(node.path)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={isCollapsed ? 'Expand node' : 'Collapse node'}
          >
            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-3.5" />
        )}

        <span className="font-semibold text-[var(--text-primary)]">{node.key}</span>
        <Badge variant={badgeVariant} className="text-[10px] uppercase">
          {node.type}
        </Badge>

        {!hasChildren && node.type === 'modified' && (
          <span className="text-[var(--text-secondary)]">
            <span className="text-red-600 dark:text-red-400 line-through mr-1.5">
              {formatJsonValuePreview(node.oldValue)}
            </span>
            <span className="text-[var(--text-muted)] mr-1.5">&rarr;</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {formatJsonValuePreview(node.newValue)}
            </span>
          </span>
        )}

        {!hasChildren && node.type === 'added' && (
          <span className="text-emerald-600 dark:text-emerald-400">
            + {formatJsonValuePreview(node.newValue)}
          </span>
        )}

        {!hasChildren && node.type === 'removed' && (
          <span className="text-red-600 dark:text-red-400">
            - {formatJsonValuePreview(node.oldValue)}
          </span>
        )}

        {!hasChildren && node.type === 'unchanged' && (
          <span className="text-[var(--text-muted)]">{formatJsonValuePreview(node.newValue)}</span>
        )}
      </div>

      {hasChildren && !isCollapsed && (
        <div className="mt-0.5 space-y-0.5">
          {node.children!.map((child) => (
            <JsonTreeNode
              key={child.path}
              node={child}
              collapsedMap={collapsedMap}
              onToggleCollapse={onToggleCollapse}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const JsonCompare: React.FC<JsonCompareProps> = ({ initialOriginal, initialModified }) => {
  const { settings, saveToHistory } = useApp();
  const [leftJson, setLeftJson] = useState(initialOriginal ?? '');
  const [rightJson, setRightJson] = useState(initialModified ?? '');
  const [options, setOptions] = useState<JsonDiffOptions>(DEFAULT_JSON_OPTIONS);
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});
  const [copiedSide, setCopiedSide] = useState<'left' | 'right' | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const leftValidation = useMemo(() => validateJson(leftJson), [leftJson]);
  const rightValidation = useMemo(() => validateJson(rightJson), [rightJson]);

  const diffResult = useMemo(() => {
    if (!leftValidation.valid || !rightValidation.valid) return null;
    return computeJsonDiff(leftValidation.data, rightValidation.data, options);
  }, [leftValidation, rightValidation, options]);

  const handleFormatBoth = (sortKeys = false) => {
    if (leftValidation.valid) setLeftJson(formatJsonString(leftJson, settings.tabSize, sortKeys));
    if (rightValidation.valid) setRightJson(formatJsonString(rightJson, settings.tabSize, sortKeys));
  };

  const handleMinifyBoth = () => {
    if (leftValidation.valid) setLeftJson(minifyJsonString(leftJson));
    if (rightValidation.valid) setRightJson(minifyJsonString(rightJson));
  };

  const handleCopyFormatted = async (side: 'left' | 'right') => {
    const raw = side === 'left' ? leftJson : rightJson;
    const valid = side === 'left' ? leftValidation.valid : rightValidation.valid;
    const text = valid ? formatJsonString(raw, settings.tabSize, options.sortKeys) : raw;
    await navigator.clipboard.writeText(text);
    setCopiedSide(side);
    setTimeout(() => setCopiedSide(null), 1500);
  };

  const toggleCollapse = (path: string) => {
    setCollapsedMap((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const handleSaveHistory = async () => {
    if (!diffResult) return;
    await saveToHistory({
      title: 'JSON Comparison',
      type: 'json',
      originalName: 'original.json',
      modifiedName: 'modified.json',
      originalContent: leftJson,
      modifiedContent: rightJson,
      stats: diffResult.stats,
      language: 'json',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => handleFormatBoth(false)} disabled={!leftValidation.valid && !rightValidation.valid}>
            <Wand2 className="w-3.5 h-3.5" />
            <span>Format JSON</span>
          </Button>
          <Button variant="default" size="sm" onClick={handleMinifyBoth} disabled={!leftValidation.valid && !rightValidation.valid}>
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Minify</span>
          </Button>
          <Button variant="default" size="sm" onClick={() => handleFormatBoth(true)} disabled={!leftValidation.valid && !rightValidation.valid}>
            <ArrowDownAZ className="w-3.5 h-3.5" />
            <span>Sort Keys</span>
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => {
              setLeftJson(rightJson);
              setRightJson(leftJson);
            }}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Swap</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="default" size="xs" onClick={() => void handleCopyFormatted('left')}>
            {copiedSide === 'left' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Original
          </Button>
          <Button variant="default" size="xs" onClick={() => void handleCopyFormatted('right')}>
            {copiedSide === 'right' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Modified
          </Button>
          {settings.historyEnabled && diffResult && (
            <Button variant="default" size="xs" onClick={() => void handleSaveHistory()}>
              {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              {savedNotice ? 'Saved' : 'Save History'}
            </Button>
          )}
        </div>
      </div>

      {/* JSON Options */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={options.ignoreKeyOrder}
            onChange={(e) => setOptions((o) => ({ ...o, ignoreKeyOrder: e.target.checked }))}
            className="accent-sky-600"
          />
          <span>Ignore object key ordering</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={options.sortKeys}
            onChange={(e) => setOptions((o) => ({ ...o, sortKeys: e.target.checked }))}
            className="accent-sky-600"
          />
          <span>Sort object keys</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={options.onlyChanged}
            onChange={(e) => setOptions((o) => ({ ...o, onlyChanged: e.target.checked }))}
            className="accent-sky-600"
          />
          <span>Display only changed properties</span>
        </label>
      </div>

      {/* Editors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <CodeEditorPanel
            title="Original JSON"
            value={leftJson}
            onChange={setLeftJson}
            language="json"
            placeholder="Paste original JSON..."
            onUpload={async () => {
              const f = await openFileUnified(settings.useNativeDialogs);
              if (f) setLeftJson(f.content);
            }}
            onSave={() => void saveFileUnified('original.json', leftJson, 'application/json', settings.useNativeDialogs)}
          />
          {leftJson.trim() !== '' && !leftValidation.valid && (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Original JSON Error: {leftValidation.error}</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <CodeEditorPanel
            title="Modified JSON"
            value={rightJson}
            onChange={setRightJson}
            language="json"
            placeholder="Paste modified JSON..."
            onUpload={async () => {
              const f = await openFileUnified(settings.useNativeDialogs);
              if (f) setRightJson(f.content);
            }}
            onSave={() => void saveFileUnified('modified.json', rightJson, 'application/json', settings.useNativeDialogs)}
          />
          {rightJson.trim() !== '' && !rightValidation.valid && (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Modified JSON Error: {rightValidation.error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      {diffResult && (
        <div className="space-y-4">
          <StatsBar stats={diffResult.stats} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Path Summary */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Path Differences
                </h3>
                <Badge variant={diffResult.isIdentical ? 'added' : 'info'}>
                  {diffResult.flatChanges.length} changes
                </Badge>
              </div>

              {diffResult.flatChanges.length === 0 ? (
                <div className="py-6 text-center text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  JSON structures are identical.
                </div>
              ) : (
                <div className="max-h-[420px] overflow-auto space-y-1.5 font-mono-code text-xs">
                  {diffResult.flatChanges.map((item) => (
                    <div
                      key={`${item.path}-${item.type}`}
                      className={cn(
                        'rounded-lg border px-3 py-2',
                        item.type === 'added' && 'border-emerald-500/25 bg-[var(--diff-add-bg)]',
                        item.type === 'removed' && 'border-red-500/25 bg-[var(--diff-del-bg)]',
                        item.type === 'modified' && 'border-amber-500/25 bg-[var(--diff-mod-bg)]'
                      )}
                    >
                      <span className="font-semibold text-[var(--text-primary)]">{item.path}: </span>
                      {item.type === 'modified' && (
                        <span>
                          <span className="text-red-600 dark:text-red-400">
                            {formatJsonValuePreview(item.oldValue)}
                          </span>{' '}
                          &rarr;{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {formatJsonValuePreview(item.newValue)}
                          </span>
                        </span>
                      )}
                      {item.type === 'added' && (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Added {formatJsonValuePreview(item.newValue)}
                        </span>
                      )}
                      {item.type === 'removed' && (
                        <span className="text-red-600 dark:text-red-400">
                          Removed {formatJsonValuePreview(item.oldValue)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Interactive Tree */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Structural Diff Tree
                </h3>
                <div className="flex items-center gap-1.5">
                  <Button variant="ghost" size="xs" onClick={() => setCollapsedMap({})}>
                    <Play className="w-3 h-3" /> Expand All
                  </Button>
                </div>
              </div>
              <div className="max-h-[420px] overflow-auto space-y-1">
                {diffResult.tree.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                    No nodes match the current filter.
                  </div>
                ) : (
                  diffResult.tree.map((node) => (
                    <JsonTreeNode
                      key={node.path || node.key}
                      node={node}
                      collapsedMap={collapsedMap}
                      onToggleCollapse={toggleCollapse}
                    />
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
