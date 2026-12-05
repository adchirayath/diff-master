import React, { useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { Upload, Trash2, ClipboardPaste, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useApp } from '@/context/AppContext';
import { getMonacoTheme } from '@/lib/monaco';

interface CodeEditorPanelProps {
  title: string;
  value: string;
  onChange: (value: string) => void;
  language?: string;
  placeholder?: string;
  onUpload?: () => void;
  onSave?: () => void;
  filename?: string;
  height?: string;
  onScrollSync?: (scrollTop: number) => void;
  externalScrollTop?: number;
}

export const CodeEditorPanel: React.FC<CodeEditorPanelProps> = ({
  title,
  value,
  onChange,
  language = 'plaintext',
  placeholder = 'Paste or type content here...',
  onUpload,
  onSave,
  filename,
  height = '280px',
}) => {
  const { resolvedTheme, settings } = useApp();
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const handleMount: OnMount = (editor) => {
    editorRef.current = editor;
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) onChange(text);
    } catch {
      editorRef.current?.focus();
    }
  };

  return (
    <div className="flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-[var(--text-primary)]">{title}</span>
          {filename && (
            <span className="truncate rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] border border-[var(--border-subtle)]">
              {filename}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            variant="ghost"
            size="xs"
            onClick={handlePaste}
            data-tooltip="Paste from clipboard"
            data-tooltip-pos="bottom"
            aria-label={`Paste into ${title}`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Paste</span>
          </Button>
          {onUpload && (
            <Button
              variant="ghost"
              size="xs"
              onClick={onUpload}
              data-tooltip="Load from file"
              data-tooltip-pos="bottom"
              aria-label={`Load file into ${title}`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Load</span>
            </Button>
          )}
          {onSave && (
            <Button
              variant="ghost"
              size="xs"
              onClick={onSave}
              disabled={!value}
              data-tooltip="Save content"
              data-tooltip-pos="bottom"
              aria-label={`Save ${title}`}
            >
              <Save className="w-3.5 h-3.5" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onChange('')}
            disabled={!value}
            data-tooltip="Clear content"
            data-tooltip-pos="bottom"
            aria-label={`Clear ${title}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <div className="relative" style={{ height }}>
        {!value && (
          <div className="pointer-events-none absolute left-14 top-2 z-10 text-xs text-[var(--text-muted)] opacity-70 font-mono-code">
            {placeholder}
          </div>
        )}
        <Editor
          height="100%"
          language={language}
          value={value}
          onChange={(val) => onChange(val ?? '')}
          onMount={handleMount}
          theme={getMonacoTheme(resolvedTheme, settings.fontColor)}
          options={{
            minimap: { enabled: false },
            fontSize: settings.editorFontSize,
            fontFamily: settings.editorFontFamily,
            tabSize: settings.tabSize,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            lineNumbers: 'on',
            renderWhitespace: 'selection',
            padding: { top: 8, bottom: 8 },
          }}
        />
      </div>
    </div>
  );
};
