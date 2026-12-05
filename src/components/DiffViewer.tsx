import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  ChevronUp,
  ChevronDown,
  Search,
  Columns2,
  AlignJustify,
  X,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { DiffViewMode, InlineToken, TextDiffResult } from '@/types/diff';
import { cn } from '@/lib/utils';

interface DiffViewerProps {
  result: TextDiffResult;
  viewMode: DiffViewMode;
  onViewModeChange: (mode: DiffViewMode) => void;
  originalLabel?: string;
  modifiedLabel?: string;
  fontSize?: number;
  searchOpen?: boolean;
  onSearchOpenChange?: (open: boolean) => void;
  externalNavSignal?: { direction: 'prev' | 'next'; seq: number } | null;
}

function renderHighlightedText(
  text: string,
  tokens: InlineToken[] | undefined,
  searchQuery: string,
  isCurrentSearchRow: boolean
) {
  const renderWithSearch = (segment: string, keyPrefix: string) => {
    if (!searchQuery) return segment;
    const lowerSeg = segment.toLowerCase();
    const lowerQ = searchQuery.toLowerCase();
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    let idx = lowerSeg.indexOf(lowerQ, cursor);
    let matchCount = 0;

    while (idx !== -1) {
      if (idx > cursor) {
        parts.push(segment.slice(cursor, idx));
      }
      parts.push(
        <mark
          key={`${keyPrefix}-m-${matchCount++}`}
          className={cn(
            'rounded-xs px-0.5',
            isCurrentSearchRow
              ? 'bg-sky-400 text-slate-950 font-semibold'
              : 'bg-amber-300/70 dark:bg-amber-500/40 text-inherit'
          )}
        >
          {segment.slice(idx, idx + searchQuery.length)}
        </mark>
      );
      cursor = idx + searchQuery.length;
      idx = lowerSeg.indexOf(lowerQ, cursor);
    }
    if (cursor < segment.length) {
      parts.push(segment.slice(cursor));
    }
    return parts.length > 0 ? parts : segment;
  };

  if (!tokens || tokens.length === 0) {
    return renderWithSearch(text, 'plain');
  }

  return tokens.map((tok, idx) => {
    const content = renderWithSearch(tok.value, `tok-${idx}`);
    if (tok.added) {
      return (
        <span key={idx} className="bg-[var(--diff-add-bg-inline)] rounded-xs">
          {content}
        </span>
      );
    }
    if (tok.removed) {
      return (
        <span key={idx} className="bg-[var(--diff-del-bg-inline)] rounded-xs line-through decoration-red-500/60">
          {content}
        </span>
      );
    }
    return <React.Fragment key={idx}>{content}</React.Fragment>;
  });
}

export const DiffViewer: React.FC<DiffViewerProps> = React.memo(
  ({
    result,
    viewMode,
    onViewModeChange,
    originalLabel = 'Original',
    modifiedLabel = 'Modified',
    fontSize = 13,
    searchOpen: controlledSearchOpen,
    onSearchOpenChange,
    externalNavSignal,
  }) => {
    const [activeDiffIdx, setActiveDiffIdx] = useState(0);
    const [internalSearchOpen, setInternalSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeMatchIdx, setActiveMatchIdx] = useState(0);

    const searchOpen = controlledSearchOpen ?? internalSearchOpen;
    const setSearchOpen = onSearchOpenChange ?? setInternalSearchOpen;

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const rowRefs = useRef<Map<number, HTMLElement>>(new Map());

    const activeDiffIndices =
      viewMode === 'side-by-side' ? result.diffIndices : result.unifiedDiffIndices;

    useEffect(() => {
      setActiveDiffIdx(0);
    }, [result, viewMode]);

    useEffect(() => {
      if (searchOpen) {
        setTimeout(() => searchInputRef.current?.focus(), 30);
      }
    }, [searchOpen]);

    const searchMatches = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return [];
      const indices: number[] = [];
      if (viewMode === 'side-by-side') {
        result.sideBySide.forEach((row, idx) => {
          if (
            row.leftText.toLowerCase().includes(q) ||
            row.rightText.toLowerCase().includes(q)
          ) {
            indices.push(idx);
          }
        });
      } else {
        result.unified.forEach((row, idx) => {
          if (row.text.toLowerCase().includes(q)) {
            indices.push(idx);
          }
        });
      }
      return indices;
    }, [searchQuery, result, viewMode]);

    useEffect(() => {
      setActiveMatchIdx(0);
    }, [searchQuery, viewMode]);

    const scrollToRow = useCallback((rowIdx: number) => {
      const el = rowRefs.current.get(rowIdx);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, []);

    const goToDiff = useCallback(
      (direction: 'prev' | 'next') => {
        if (activeDiffIndices.length === 0) return;
        setActiveDiffIdx((prev) => {
          const next =
            direction === 'next'
              ? (prev + 1) % activeDiffIndices.length
              : (prev - 1 + activeDiffIndices.length) % activeDiffIndices.length;
          scrollToRow(activeDiffIndices[next]);
          return next;
        });
      },
      [activeDiffIndices, scrollToRow]
    );

    useEffect(() => {
      if (externalNavSignal) {
        goToDiff(externalNavSignal.direction);
      }
    }, [externalNavSignal, goToDiff]);

    const goToMatch = useCallback(
      (direction: 'prev' | 'next') => {
        if (searchMatches.length === 0) return;
        setActiveMatchIdx((prev) => {
          const next =
            direction === 'next'
              ? (prev + 1) % searchMatches.length
              : (prev - 1 + searchMatches.length) % searchMatches.length;
          scrollToRow(searchMatches[next]);
          return next;
        });
      },
      [searchMatches, scrollToRow]
    );

    const setRowRef = useCallback((idx: number, el: HTMLElement | null) => {
      if (el) rowRefs.current.set(idx, el);
      else rowRefs.current.delete(idx);
    }, []);

    const currentHighlightedDiffRow = activeDiffIndices[activeDiffIdx] ?? -1;
    const currentSearchRow = searchMatches[activeMatchIdx] ?? -1;

    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
        {/* Viewer Header Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => onViewModeChange('side-by-side')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  viewMode === 'side-by-side'
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Side-by-Side
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('unified')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  viewMode === 'unified'
                    ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                <AlignJustify className="w-3.5 h-3.5" />
                Unified Inline
              </button>
            </div>

            {result.isIdentical && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 ml-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Contents are identical
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Search bar */}
            {searchOpen ? (
              <div className="flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      goToMatch(e.shiftKey ? 'prev' : 'next');
                    } else if (e.key === 'Escape') {
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Search diff..."
                  className="w-36 bg-transparent text-xs text-[var(--text-primary)] focus:outline-none"
                  aria-label="Search within comparison results"
                />
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {searchMatches.length > 0 ? `${activeMatchIdx + 1}/${searchMatches.length}` : '0/0'}
                </span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => goToMatch('prev')} aria-label="Previous search match">
                  <ChevronUp className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => goToMatch('next')} aria-label="Next search match">
                  <ChevronDown className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                  }}
                  aria-label="Close search"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <Button
                variant="default"
                size="xs"
                onClick={() => setSearchOpen(true)}
                data-tooltip="Search in diff (Ctrl+F)"
              >
                <Search className="w-3.5 h-3.5" />
                Search
              </Button>
            )}

            {/* Difference Navigation */}
            <div className="flex items-center gap-1 border-l border-[var(--border-subtle)] pl-2">
              <span className="text-xs text-[var(--text-muted)] tabular-nums mr-1">
                {activeDiffIndices.length > 0
                  ? `Diff ${activeDiffIdx + 1} / ${activeDiffIndices.length}`
                  : '0 diffs'}
              </span>
              <Button
                variant="default"
                size="xs"
                onClick={() => goToDiff('prev')}
                disabled={activeDiffIndices.length === 0}
                data-tooltip="Previous difference (Alt+Up)"
                aria-label="Previous difference"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="default"
                size="xs"
                onClick={() => goToDiff('next')}
                disabled={activeDiffIndices.length === 0}
                data-tooltip="Next difference (Alt+Down)"
                aria-label="Next difference"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Diff Body */}
        <div
          ref={scrollContainerRef}
          className="max-h-[540px] overflow-auto font-mono-code"
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.55 }}
        >
          {viewMode === 'side-by-side' ? (
            <table className="w-full border-collapse table-fixed min-w-[640px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-xs font-sans text-[var(--text-secondary)]">
                <tr>
                  <th className="w-12 py-1.5 px-2 text-right font-medium border-r border-[var(--border-subtle)]">#</th>
                  <th className="w-[calc(50%-3rem)] py-1.5 px-3 text-left font-medium border-r border-[var(--border-strong)] truncate">
                    {originalLabel}
                  </th>
                  <th className="w-12 py-1.5 px-2 text-right font-medium border-r border-[var(--border-subtle)]">#</th>
                  <th className="w-[calc(50%-3rem)] py-1.5 px-3 text-left font-medium truncate">
                    {modifiedLabel}
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.sideBySide.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm font-sans text-[var(--text-muted)]">
                      No lines to display.
                    </td>
                  </tr>
                ) : (
                  result.sideBySide.map((row, idx) => {
                    const isActiveDiff = idx === currentHighlightedDiffRow;
                    const isSearchRow = idx === currentSearchRow;
                    const leftBg =
                      row.type === 'removed' || row.type === 'modified'
                        ? 'bg-[var(--diff-del-bg)]'
                        : '';
                    const rightBg =
                      row.type === 'added' || row.type === 'modified'
                        ? 'bg-[var(--diff-add-bg)]'
                        : '';

                    return (
                      <tr
                        key={row.id}
                        ref={(el) => setRowRef(idx, el)}
                        className={cn(
                          'border-b border-[var(--border-subtle)]/40',
                          isActiveDiff && 'ring-1 ring-inset ring-sky-500/70'
                        )}
                      >
                        <td
                          className={cn(
                            'w-12 px-2 py-0.5 text-right text-[11px] select-none text-[var(--text-muted)] border-r border-[var(--border-subtle)] align-top',
                            leftBg
                          )}
                        >
                          {row.leftLineNumber ?? ''}
                        </td>
                        <td
                          className={cn(
                            'px-3 py-0.5 whitespace-pre-wrap break-all border-r border-[var(--border-strong)] align-top',
                            leftBg
                          )}
                        >
                          {row.type === 'removed' && (
                            <span className="inline-block w-4 select-none text-red-600 dark:text-red-400 font-bold" aria-label="Removed">
                              -
                            </span>
                          )}
                          {row.type === 'modified' && (
                            <span className="inline-block w-4 select-none text-amber-600 dark:text-amber-400 font-bold" aria-label="Modified">
                              ~
                            </span>
                          )}
                          {renderHighlightedText(row.leftText, row.leftTokens, searchQuery, isSearchRow)}
                        </td>
                        <td
                          className={cn(
                            'w-12 px-2 py-0.5 text-right text-[11px] select-none text-[var(--text-muted)] border-r border-[var(--border-subtle)] align-top',
                            rightBg
                          )}
                        >
                          {row.rightLineNumber ?? ''}
                        </td>
                        <td
                          className={cn(
                            'px-3 py-0.5 whitespace-pre-wrap break-all align-top',
                            rightBg
                          )}
                        >
                          {row.type === 'added' && (
                            <span className="inline-block w-4 select-none text-emerald-600 dark:text-emerald-400 font-bold" aria-label="Added">
                              +
                            </span>
                          )}
                          {row.type === 'modified' && (
                            <span className="inline-block w-4 select-none text-amber-600 dark:text-amber-400 font-bold" aria-label="Modified">
                              ~
                            </span>
                          )}
                          {renderHighlightedText(row.rightText, row.rightTokens, searchQuery, isSearchRow)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10 bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)] text-xs font-sans text-[var(--text-secondary)]">
                <tr>
                  <th className="w-12 py-1.5 px-2 text-right font-medium border-r border-[var(--border-subtle)]">Old</th>
                  <th className="w-12 py-1.5 px-2 text-right font-medium border-r border-[var(--border-subtle)]">New</th>
                  <th className="w-7 py-1.5 text-center font-medium border-r border-[var(--border-subtle)]"></th>
                  <th className="py-1.5 px-3 text-left font-medium">Unified Diff</th>
                </tr>
              </thead>
              <tbody>
                {result.unified.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm font-sans text-[var(--text-muted)]">
                      No lines to display.
                    </td>
                  </tr>
                ) : (
                  result.unified.map((row, idx) => {
                    const isActiveDiff = idx === currentHighlightedDiffRow;
                    const isSearchRow = idx === currentSearchRow;
                    const rowBg =
                      row.type === 'added'
                        ? 'bg-[var(--diff-add-bg)]'
                        : row.type === 'removed'
                        ? 'bg-[var(--diff-del-bg)]'
                        : '';

                    return (
                      <tr
                        key={row.id}
                        ref={(el) => setRowRef(idx, el)}
                        className={cn(
                          'border-b border-[var(--border-subtle)]/40',
                          rowBg,
                          isActiveDiff && 'ring-1 ring-inset ring-sky-500/70'
                        )}
                      >
                        <td className="w-12 px-2 py-0.5 text-right text-[11px] select-none text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                          {row.leftLineNumber ?? ''}
                        </td>
                        <td className="w-12 px-2 py-0.5 text-right text-[11px] select-none text-[var(--text-muted)] border-r border-[var(--border-subtle)]">
                          {row.rightLineNumber ?? ''}
                        </td>
                        <td className="w-7 px-1 py-0.5 text-center font-bold select-none border-r border-[var(--border-subtle)]">
                          {row.type === 'added' ? (
                            <span className="text-emerald-600 dark:text-emerald-400">+</span>
                          ) : row.type === 'removed' ? (
                            <span className="text-red-600 dark:text-red-400">-</span>
                          ) : (
                            ' '
                          )}
                        </td>
                        <td className="px-3 py-0.5 whitespace-pre-wrap break-all">
                          {renderHighlightedText(row.text, row.tokens, searchQuery, isSearchRow)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }
);

DiffViewer.displayName = 'DiffViewer';
