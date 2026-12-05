import type {
  DiffStats,
  JsonDiffChangeType,
  JsonDiffNode,
  JsonDiffOptions,
  JsonDiffResult,
} from '@/types/diff';

export const DEFAULT_JSON_OPTIONS: JsonDiffOptions = {
  ignoreKeyOrder: true,
  ignoreWhitespace: true,
  sortKeys: false,
  onlyChanged: false,
};

export interface JsonValidationResult {
  valid: boolean;
  data?: unknown;
  error?: string;
}

export function validateJson(input: string): JsonValidationResult {
  if (input.trim() === '') {
    return { valid: false, error: 'JSON input is empty' };
  }
  try {
    const data = JSON.parse(input);
    return { valid: true, data };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid JSON',
    };
  }
}

export function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortJsonKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function formatJsonString(input: string, indent = 2, sortKeys = false): string {
  const parsed = JSON.parse(input);
  const target = sortKeys ? sortJsonKeysDeep(parsed) : parsed;
  return JSON.stringify(target, null, indent);
}

export function minifyJsonString(input: string, sortKeys = false): string {
  const parsed = JSON.parse(input);
  const target = sortKeys ? sortJsonKeysDeep(parsed) : parsed;
  return JSON.stringify(target);
}

function getValueType(val: unknown): 'object' | 'array' | 'primitive' {
  if (Array.isArray(val)) return 'array';
  if (val !== null && typeof val === 'object') return 'object';
  return 'primitive';
}

function compareValues(
  left: unknown,
  right: unknown,
  path: string,
  key: string,
  depth: number,
  options: JsonDiffOptions,
  flatChanges: JsonDiffNode[],
  counters: { additions: number; deletions: number; modifications: number; unchanged: number }
): JsonDiffNode | null {
  const leftType = getValueType(left);
  const rightType = getValueType(right);

  if (leftType === 'object' && rightType === 'object') {
    const leftObj = left as Record<string, unknown>;
    const rightObj = right as Record<string, unknown>;

    const leftKeys = Object.keys(leftObj);
    const rightKeys = Object.keys(rightObj);
    const allKeysSet = new Set([...leftKeys, ...rightKeys]);
    const allKeys = options.sortKeys || options.ignoreKeyOrder
      ? Array.from(allKeysSet).sort()
      : Array.from(allKeysSet);

    const children: JsonDiffNode[] = [];
    let hasAnyChange = false;

    for (const k of allKeys) {
      const childPath = path ? `${path}.${k}` : k;
      const inLeft = Object.prototype.hasOwnProperty.call(leftObj, k);
      const inRight = Object.prototype.hasOwnProperty.call(rightObj, k);

      if (!inLeft && inRight) {
        hasAnyChange = true;
        counters.additions++;
        const node: JsonDiffNode = {
          path: childPath,
          key: k,
          type: 'added',
          newValue: rightObj[k],
          valueType: getValueType(rightObj[k]),
          depth: depth + 1,
        };
        flatChanges.push(node);
        children.push(node);
      } else if (inLeft && !inRight) {
        hasAnyChange = true;
        counters.deletions++;
        const node: JsonDiffNode = {
          path: childPath,
          key: k,
          type: 'removed',
          oldValue: leftObj[k],
          valueType: getValueType(leftObj[k]),
          depth: depth + 1,
        };
        flatChanges.push(node);
        children.push(node);
      } else {
        const childNode = compareValues(
          leftObj[k],
          rightObj[k],
          childPath,
          k,
          depth + 1,
          options,
          flatChanges,
          counters
        );
        if (childNode) {
          if (childNode.type !== 'unchanged') hasAnyChange = true;
          children.push(childNode);
        }
      }
    }

    if (options.onlyChanged && !hasAnyChange) {
      return null;
    }

    return {
      path,
      key,
      type: hasAnyChange ? 'modified' : 'unchanged',
      valueType: 'object',
      children,
      depth,
    };
  }

  if (leftType === 'array' && rightType === 'array') {
    const leftArr = left as unknown[];
    const rightArr = right as unknown[];
    const maxLen = Math.max(leftArr.length, rightArr.length);
    const children: JsonDiffNode[] = [];
    let hasAnyChange = false;

    for (let i = 0; i < maxLen; i++) {
      const childPath = `${path}[${i}]`;
      const childKey = `[${i}]`;

      if (i >= leftArr.length) {
        hasAnyChange = true;
        counters.additions++;
        const node: JsonDiffNode = {
          path: childPath,
          key: childKey,
          type: 'added',
          newValue: rightArr[i],
          valueType: getValueType(rightArr[i]),
          depth: depth + 1,
        };
        flatChanges.push(node);
        children.push(node);
      } else if (i >= rightArr.length) {
        hasAnyChange = true;
        counters.deletions++;
        const node: JsonDiffNode = {
          path: childPath,
          key: childKey,
          type: 'removed',
          oldValue: leftArr[i],
          valueType: getValueType(leftArr[i]),
          depth: depth + 1,
        };
        flatChanges.push(node);
        children.push(node);
      } else {
        const childNode = compareValues(
          leftArr[i],
          rightArr[i],
          childPath,
          childKey,
          depth + 1,
          options,
          flatChanges,
          counters
        );
        if (childNode) {
          if (childNode.type !== 'unchanged') hasAnyChange = true;
          children.push(childNode);
        }
      }
    }

    if (options.onlyChanged && !hasAnyChange) {
      return null;
    }

    return {
      path,
      key,
      type: hasAnyChange ? 'modified' : 'unchanged',
      valueType: 'array',
      children,
      depth,
    };
  }

  // Primitive or type mismatch
  const isEqual = Object.is(left, right);
  const type: JsonDiffChangeType = isEqual ? 'unchanged' : 'modified';

  if (isEqual) {
    counters.unchanged++;
    if (options.onlyChanged) return null;
  } else {
    counters.modifications++;
  }

  const node: JsonDiffNode = {
    path,
    key,
    type,
    oldValue: left,
    newValue: right,
    valueType: rightType,
    depth,
  };

  if (!isEqual) {
    flatChanges.push(node);
  }

  return node;
}

export function computeJsonDiff(
  leftData: unknown,
  rightData: unknown,
  options: JsonDiffOptions = DEFAULT_JSON_OPTIONS
): JsonDiffResult {
  const flatChanges: JsonDiffNode[] = [];
  const counters = { additions: 0, deletions: 0, modifications: 0, unchanged: 0 };

  const root = compareValues(leftData, rightData, '', 'root', 0, options, flatChanges, counters);

  const tree = root ? (root.children ? root.children : [root]) : [];
  const totalChanged = counters.additions + counters.deletions + counters.modifications;
  const totalItems = totalChanged + counters.unchanged;

  const stats: DiffStats = {
    additions: counters.additions,
    deletions: counters.deletions,
    modifications: counters.modifications,
    unchanged: counters.unchanged,
    totalChanged,
    changePercentage: totalItems === 0 ? 0 : Math.round((totalChanged / totalItems) * 1000) / 10,
  };

  return {
    tree,
    flatChanges,
    stats,
    isIdentical: totalChanged === 0,
  };
}

export function formatJsonValuePreview(val: unknown): string {
  if (val === undefined) return 'undefined';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'object' && val !== null) return JSON.stringify(val);
  return String(val);
}
