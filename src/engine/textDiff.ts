import { diffArrays, diffChars, diffWordsWithSpace, createTwoFilesPatch } from 'diff';
import type {
  DiffOptions,
  DiffStats,
  InlineToken,
  SideBySideRow,
  TextDiffResult,
  UnifiedRow,
} from '@/types/diff';

export const DEFAULT_DIFF_OPTIONS: DiffOptions = {
  ignoreCase: false,
  ignoreWhitespace: false,
  ignoreBlankLines: false,
  ignoreLineEndings: true,
  ignoreTrailingSpaces: false,
  ignoreLeadingSpaces: false,
  trimWhitespace: false,
  showUnchangedLines: true,
  level: 'word',
};

interface NormalizedLine {
  original: string;
  normalized: string;
  originalLineNumber: number;
}

function normalizeLine(line: string, options: DiffOptions): string {
  let result = line;
  if (options.ignoreLineEndings) {
    result = result.replace(/\r$/, '');
  }
  if (options.trimWhitespace) {
    result = result.trim();
  } else {
    if (options.ignoreLeadingSpaces) {
      result = result.replace(/^[ \t]+/, '');
    }
    if (options.ignoreTrailingSpaces) {
      result = result.replace(/[ \t]+$/, '');
    }
  }
  if (options.ignoreWhitespace) {
    result = result.replace(/\s+/g, '');
  }
  if (options.ignoreCase) {
    result = result.toLowerCase();
  }
  return result;
}

function splitAndNormalize(text: string, options: DiffOptions): NormalizedLine[] {
  const rawLines = options.ignoreLineEndings
    ? text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
    : text.split('\n');

  const lines: NormalizedLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const original = rawLines[i];
    if (options.ignoreBlankLines && original.trim() === '') {
      continue;
    }
    lines.push({
      original,
      normalized: normalizeLine(original, options),
      originalLineNumber: i + 1,
    });
  }
  return lines;
}

function computeInlineTokens(
  left: string,
  right: string,
  options: DiffOptions
): { leftTokens: InlineToken[]; rightTokens: InlineToken[] } {
  if (options.level === 'line') {
    return {
      leftTokens: [{ value: left, removed: true }],
      rightTokens: [{ value: right, added: true }],
    };
  }

  const parts =
    options.level === 'char'
      ? diffChars(left, right, { ignoreCase: options.ignoreCase })
      : diffWordsWithSpace(left, right, { ignoreCase: options.ignoreCase });

  const leftTokens: InlineToken[] = [];
  const rightTokens: InlineToken[] = [];

  for (const part of parts) {
    if (part.added) {
      rightTokens.push({ value: part.value, added: true });
    } else if (part.removed) {
      leftTokens.push({ value: part.value, removed: true });
    } else {
      leftTokens.push({ value: part.value });
      rightTokens.push({ value: part.value });
    }
  }

  return { leftTokens, rightTokens };
}

export function computeTextDiff(
  originalText: string,
  modifiedText: string,
  options: DiffOptions = DEFAULT_DIFF_OPTIONS,
  originalFilename = 'Original',
  modifiedFilename = 'Modified'
): TextDiffResult {
  const leftLines = splitAndNormalize(originalText, options);
  const rightLines = splitAndNormalize(modifiedText, options);

  const leftNormalized = leftLines.map((l) => l.normalized);
  const rightNormalized = rightLines.map((r) => r.normalized);

  const hunks = diffArrays(leftNormalized, rightNormalized);

  const sideBySide: SideBySideRow[] = [];
  const unified: UnifiedRow[] = [];

  let leftIdx = 0;
  let rightIdx = 0;
  let rowId = 0;
  let unifiedId = 0;

  let additions = 0;
  let deletions = 0;
  let modifications = 0;
  let unchanged = 0;

  for (let h = 0; h < hunks.length; h++) {
    const hunk = hunks[h];

    // Pair consecutive removed + added hunks as modifications in side-by-side view
    if (hunk.removed && h + 1 < hunks.length && hunks[h + 1].added) {
      const removedCount = hunk.count ?? hunk.value.length;
      const addedHunk = hunks[h + 1];
      const addedCount = addedHunk.count ?? addedHunk.value.length;
      const maxPairs = Math.max(removedCount, addedCount);

      for (let i = 0; i < maxPairs; i++) {
        const hasLeft = i < removedCount;
        const hasRight = i < addedCount;
        const leftItem = hasLeft ? leftLines[leftIdx + i] : null;
        const rightItem = hasRight ? rightLines[rightIdx + i] : null;

        if (leftItem && rightItem) {
          modifications++;
          const { leftTokens, rightTokens } = computeInlineTokens(
            leftItem.original,
            rightItem.original,
            options
          );
          sideBySide.push({
            id: rowId++,
            type: 'modified',
            leftLineNumber: leftItem.originalLineNumber,
            rightLineNumber: rightItem.originalLineNumber,
            leftText: leftItem.original,
            rightText: rightItem.original,
            leftTokens,
            rightTokens,
            isDiffStart: i === 0,
          });
        } else if (leftItem) {
          deletions++;
          sideBySide.push({
            id: rowId++,
            type: 'removed',
            leftLineNumber: leftItem.originalLineNumber,
            rightLineNumber: null,
            leftText: leftItem.original,
            rightText: '',
            isDiffStart: i === 0,
          });
        } else if (rightItem) {
          additions++;
          sideBySide.push({
            id: rowId++,
            type: 'added',
            leftLineNumber: null,
            rightLineNumber: rightItem.originalLineNumber,
            leftText: '',
            rightText: rightItem.original,
            isDiffStart: i === 0,
          });
        }
      }

      // Unified rows: all removed then all added
      for (let i = 0; i < removedCount; i++) {
        const leftItem = leftLines[leftIdx + i];
        unified.push({
          id: unifiedId++,
          type: 'removed',
          leftLineNumber: leftItem.originalLineNumber,
          rightLineNumber: null,
          text: leftItem.original,
          isDiffStart: i === 0,
        });
      }
      for (let i = 0; i < addedCount; i++) {
        const rightItem = rightLines[rightIdx + i];
        unified.push({
          id: unifiedId++,
          type: 'added',
          leftLineNumber: null,
          rightLineNumber: rightItem.originalLineNumber,
          text: rightItem.original,
        });
      }

      leftIdx += removedCount;
      rightIdx += addedCount;
      h++; // skip paired added hunk
      continue;
    }

    const count = hunk.count ?? hunk.value.length;

    if (hunk.removed) {
      for (let i = 0; i < count; i++) {
        const leftItem = leftLines[leftIdx + i];
        deletions++;
        sideBySide.push({
          id: rowId++,
          type: 'removed',
          leftLineNumber: leftItem.originalLineNumber,
          rightLineNumber: null,
          leftText: leftItem.original,
          rightText: '',
          isDiffStart: i === 0,
        });
        unified.push({
          id: unifiedId++,
          type: 'removed',
          leftLineNumber: leftItem.originalLineNumber,
          rightLineNumber: null,
          text: leftItem.original,
          isDiffStart: i === 0,
        });
      }
      leftIdx += count;
    } else if (hunk.added) {
      for (let i = 0; i < count; i++) {
        const rightItem = rightLines[rightIdx + i];
        additions++;
        sideBySide.push({
          id: rowId++,
          type: 'added',
          leftLineNumber: null,
          rightLineNumber: rightItem.originalLineNumber,
          leftText: '',
          rightText: rightItem.original,
          isDiffStart: i === 0,
        });
        unified.push({
          id: unifiedId++,
          type: 'added',
          leftLineNumber: null,
          rightLineNumber: rightItem.originalLineNumber,
          text: rightItem.original,
          isDiffStart: i === 0,
        });
      }
      rightIdx += count;
    } else {
      for (let i = 0; i < count; i++) {
        const leftItem = leftLines[leftIdx + i];
        const rightItem = rightLines[rightIdx + i];
        unchanged++;
        if (options.showUnchangedLines) {
          sideBySide.push({
            id: rowId++,
            type: 'unchanged',
            leftLineNumber: leftItem.originalLineNumber,
            rightLineNumber: rightItem.originalLineNumber,
            leftText: leftItem.original,
            rightText: rightItem.original,
          });
          unified.push({
            id: unifiedId++,
            type: 'unchanged',
            leftLineNumber: leftItem.originalLineNumber,
            rightLineNumber: rightItem.originalLineNumber,
            text: rightItem.original,
          });
        }
      }
      leftIdx += count;
      rightIdx += count;
    }
  }

  const totalChanged = additions + deletions + modifications;
  const totalLines = totalChanged + unchanged;
  const changePercentage =
    totalLines === 0 ? 0 : Math.round((totalChanged / totalLines) * 1000) / 10;

  const stats: DiffStats = {
    additions,
    deletions,
    modifications,
    unchanged,
    totalChanged,
    changePercentage,
  };

  const diffIndices = sideBySide
    .map((row, idx) => (row.isDiffStart ? idx : -1))
    .filter((idx) => idx !== -1);

  const unifiedDiffIndices = unified
    .map((row, idx) => (row.isDiffStart ? idx : -1))
    .filter((idx) => idx !== -1);

  const unifiedPatch = createTwoFilesPatch(
    originalFilename,
    modifiedFilename,
    originalText,
    modifiedText,
    '',
    '',
    { context: 3 }
  );

  return {
    sideBySide,
    unified,
    stats,
    diffIndices,
    unifiedDiffIndices,
    unifiedPatch,
    isIdentical: totalChanged === 0,
  };
}
