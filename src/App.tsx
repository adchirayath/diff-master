import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider } from '@/context/AppContext';
import { DesktopTitleBar } from '@/components/DesktopTitleBar';
import { Header } from '@/components/Header';
import { Dashboard } from '@/pages/Dashboard';
import { SettingsPage } from '@/pages/SettingsPage';
import { HelpPage } from '@/pages/HelpPage';
import type { ActiveRoute, ComparisonHistoryItem } from '@/types/diff';

const TextCompare = lazy(() =>
  import('@/pages/TextCompare').then((m) => ({ default: m.TextCompare }))
);
const FileCompare = lazy(() =>
  import('@/pages/FileCompare').then((m) => ({ default: m.FileCompare }))
);
const JsonCompare = lazy(() =>
  import('@/pages/JsonCompare').then((m) => ({ default: m.JsonCompare }))
);

const PageLoader: React.FC = () => (
  <div className="flex h-64 items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
    <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
    <span>Loading workspace...</span>
  </div>
);

const AppShell: React.FC = () => {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  const [reopenedItem, setReopenedItem] = useState<ComparisonHistoryItem | null>(null);

  useEffect(() => {
    const cleanup = window.electronAPI?.onMenuNavigate((route) => {
      if (
        route === 'home' ||
        route === 'text' ||
        route === 'file' ||
        route === 'json' ||
        route === 'settings' ||
        route === 'help'
      ) {
        setActiveRoute(route);
      }
    });
    return () => {
      cleanup?.();
    };
  }, []);

  const handleReopenHistory = (item: ComparisonHistoryItem) => {
    setReopenedItem(item);
    setActiveRoute(item.type === 'json' ? 'json' : 'text');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <DesktopTitleBar
        onNavigate={(r) => {
          setReopenedItem(null);
          setActiveRoute(r);
        }}
      />
      <Header
        activeRoute={activeRoute}
        onNavigate={(r) => {
          setReopenedItem(null);
          setActiveRoute(r);
        }}
      />

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          {activeRoute === 'home' && (
            <Dashboard
              onNavigate={(r) => {
                setReopenedItem(null);
                setActiveRoute(r);
              }}
              onReopenHistory={handleReopenHistory}
            />
          )}
          {activeRoute === 'text' && (
            <TextCompare
              key={reopenedItem?.id ?? 'text-default'}
              initialOriginal={reopenedItem?.type === 'text' || reopenedItem?.type === 'file' ? reopenedItem.originalContent : undefined}
              initialModified={reopenedItem?.type === 'text' || reopenedItem?.type === 'file' ? reopenedItem.modifiedContent : undefined}
              initialLanguage={reopenedItem?.language}
              initialOriginalName={reopenedItem?.originalName}
              initialModifiedName={reopenedItem?.modifiedName}
            />
          )}
          {activeRoute === 'file' && <FileCompare />}
          {activeRoute === 'json' && (
            <JsonCompare
              key={reopenedItem?.id ?? 'json-default'}
              initialOriginal={reopenedItem?.type === 'json' ? reopenedItem.originalContent : undefined}
              initialModified={reopenedItem?.type === 'json' ? reopenedItem.modifiedContent : undefined}
            />
          )}
          {activeRoute === 'settings' && <SettingsPage />}
          {activeRoute === 'help' && <HelpPage />}
        </Suspense>
      </main>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
