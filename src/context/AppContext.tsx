import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { AppSettings, ComparisonHistoryItem } from '@/types/diff';
import { getHexLuminance, isReadableFontColor } from '@/lib/utils';
import {
  getAllHistory,
  addHistoryItem,
  renameHistoryItem,
  deleteHistoryItem,
  clearAllHistory,
} from '@/services/historyService';

const SETTINGS_STORAGE_KEY = 'diffmaster.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  fontColor: 'auto',
  editorFontSize: 13,
  editorFontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
  tabSize: 2,
  defaultViewMode: 'side-by-side',
  autoCompare: true,
  defaultDiffLevel: 'word',
  defaultOptions: {
    ignoreCase: false,
    ignoreWhitespace: false,
    ignoreBlankLines: false,
    ignoreLineEndings: true,
    ignoreTrailingSpaces: false,
    ignoreLeadingSpaces: false,
    trimWhitespace: false,
    showUnchangedLines: true,
    level: 'word',
  },
  historyEnabled: true,
  useNativeDialogs: true,
  rememberWindowSize: true,
  restoreLastWorkspace: false,
};

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
  resolvedTheme: 'dark' | 'light';
  toggleTheme: () => void;
  history: ComparisonHistoryItem[];
  saveToHistory: (item: Omit<ComparisonHistoryItem, 'id' | 'timestamp'>) => Promise<void>;
  renameHistory: (id: string, title: string) => Promise<void>;
  removeHistory: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      defaultOptions: {
        ...DEFAULT_SETTINGS.defaultOptions,
        ...(parsed.defaultOptions ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(loadStoredSettings);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true
  );
  const [history, setHistory] = useState<ComparisonHistoryItem[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    settings.theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    void window.electronAPI?.syncTheme({ theme: settings.theme, resolved: resolvedTheme });
  }, [resolvedTheme, settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (
      settings.fontColor &&
      settings.fontColor !== 'auto' &&
      isReadableFontColor(settings.fontColor, resolvedTheme)
    ) {
      root.style.setProperty('--text-primary', settings.fontColor);
      root.style.setProperty('--btn-primary-bg', settings.fontColor);
      const lum = getHexLuminance(settings.fontColor) ?? 0;
      root.style.setProperty('--btn-primary-fg', lum > 0.42 ? '#000000' : '#ffffff');
    } else {
      root.style.removeProperty('--text-primary');
      root.style.removeProperty('--btn-primary-bg');
      root.style.removeProperty('--btn-primary-fg');
    }
  }, [settings.fontColor, resolvedTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota issues
    }
  }, [settings]);

  const refreshHistory = useCallback(async () => {
    try {
      const items = await getAllHistory();
      setHistory(items);
    } catch {
      // IndexedDB unavailable in restricted environments
    }
  }, []);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: resolvedTheme === 'dark' ? 'light' : 'dark',
    }));
  }, [resolvedTheme]);

  const saveToHistory = useCallback(
    async (item: Omit<ComparisonHistoryItem, 'id' | 'timestamp'>) => {
      if (!settings.historyEnabled) return;
      const entry: ComparisonHistoryItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
      };
      await addHistoryItem(entry);
      await refreshHistory();
    },
    [settings.historyEnabled, refreshHistory]
  );

  const renameHistory = useCallback(
    async (id: string, title: string) => {
      await renameHistoryItem(id, title);
      await refreshHistory();
    },
    [refreshHistory]
  );

  const removeHistory = useCallback(
    async (id: string) => {
      await deleteHistoryItem(id);
      await refreshHistory();
    },
    [refreshHistory]
  );

  const clearHistory = useCallback(async () => {
    await clearAllHistory();
    setHistory([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        resetSettings,
        resolvedTheme,
        toggleTheme,
        history,
        saveToHistory,
        renameHistory,
        removeHistory,
        clearHistory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
