export type ActiveRoute = 'home' | 'text' | 'file' | 'json' | 'settings' | 'help';
export type ThemeMode = 'light' | 'dark' | 'system';

export type DiffViewMode = 'side-by-side' | 'unified';
export type DiffLevel = 'line' | 'word' | 'char';

export interface DiffOptions {
  ignoreCase: boolean;
  ignoreWhitespace: boolean;
  ignoreBlankLines: boolean;
  ignoreLineEndings: boolean;
  ignoreTrailingSpaces: boolean;
  ignoreLeadingSpaces: boolean;
  trimWhitespace: boolean;
  showUnchangedLines: boolean;
  level: DiffLevel;
}

export interface InlineToken {
  value: string;
  added?: boolean;
  removed?: boolean;
}

export type LineChangeType = 'unchanged' | 'added' | 'removed' | 'modified';

export interface SideBySideRow {
  id: number;
  type: LineChangeType;
  leftLineNumber: number | null;
  rightLineNumber: number | null;
  leftText: string;
  rightText: string;
  leftTokens?: InlineToken[];
  rightTokens?: InlineToken[];
  isDiffStart?: boolean;
}

export interface UnifiedRow {
  id: number;
  type: 'unchanged' | 'added' | 'removed';
  leftLineNumber: number | null;
  rightLineNumber: number | null;
  text: string;
  tokens?: InlineToken[];
  isDiffStart?: boolean;
}

export interface DiffStats {
  additions: number;
  deletions: number;
  modifications: number;
  unchanged: number;
  totalChanged: number;
  changePercentage: number;
}

export interface TextDiffResult {
  sideBySide: SideBySideRow[];
  unified: UnifiedRow[];
  stats: DiffStats;
  diffIndices: number[];
  unifiedDiffIndices: number[];
  unifiedPatch: string;
  isIdentical: boolean;
}

export type JsonDiffChangeType = 'added' | 'removed' | 'modified' | 'unchanged';

export interface JsonDiffNode {
  path: string;
  key: string;
  type: JsonDiffChangeType;
  oldValue?: unknown;
  newValue?: unknown;
  valueType: 'object' | 'array' | 'primitive';
  children?: JsonDiffNode[];
  depth: number;
}

export interface JsonDiffOptions {
  ignoreKeyOrder: boolean;
  ignoreWhitespace: boolean;
  sortKeys: boolean;
  onlyChanged: boolean;
}

export interface JsonDiffResult {
  tree: JsonDiffNode[];
  flatChanges: JsonDiffNode[];
  stats: DiffStats;
  isIdentical: boolean;
}

export interface LoadedFile {
  name: string;
  size: number;
  extension: string;
  language: string;
  content: string;
  path?: string;
}

export type ComparisonType = 'text' | 'file' | 'json';

export interface ComparisonHistoryItem {
  id: string;
  title: string;
  type: ComparisonType;
  timestamp: number;
  originalName: string;
  modifiedName: string;
  originalContent: string;
  modifiedContent: string;
  stats: DiffStats;
  language?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  fontColor: string;
  editorFontSize: number;
  editorFontFamily: string;
  tabSize: number;
  defaultViewMode: DiffViewMode;
  autoCompare: boolean;
  defaultDiffLevel: DiffLevel;
  defaultOptions: DiffOptions;
  historyEnabled: boolean;
  useNativeDialogs: boolean;
  rememberWindowSize: boolean;
  restoreLastWorkspace: boolean;
}
