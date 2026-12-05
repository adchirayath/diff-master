import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { isReadableFontColor } from '@/lib/utils';

// Configure Monaco to load 100% locally without any CDN requests (essential for Electron offline mode & CSP)
self.MonacoEnvironment = {
  getWorker(_: unknown, label: string) {
    if (label === 'json') return new jsonWorker();
    if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
    if (label === 'typescript' || label === 'javascript') return new tsWorker();
    return new editorWorker();
  },
};

loader.config({ monaco });

monaco.editor.defineTheme('diffmaster-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: '', foreground: 'FFFFFF', background: '000000' },
  ],
  colors: {
    'editor.background': '#000000',
    'editor.foreground': '#FFFFFF',
    'editorGutter.background': '#000000',
    'editorLineNumber.foreground': '#737373',
    'editorLineNumber.activeForeground': '#FFFFFF',
    'editor.lineHighlightBackground': '#0F0F0F',
    'editorWidget.background': '#0A0A0A',
    'editorWidget.border': '#262626',
  },
});

export function getMonacoTheme(resolvedTheme: 'dark' | 'light', fontColor: string): string {
  const isCustom =
    Boolean(fontColor && fontColor !== 'auto') && isReadableFontColor(fontColor, resolvedTheme);
  const cleanHex = fontColor.replace(/^#/, '');

  if (resolvedTheme === 'dark') {
    const fg = isCustom ? fontColor : '#FFFFFF';
    const tokenFg = isCustom ? cleanHex : 'FFFFFF';
    monaco.editor.defineTheme('diffmaster-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [{ token: '', foreground: tokenFg, background: '000000' }],
      colors: {
        'editor.background': '#000000',
        'editor.foreground': fg,
        'editorGutter.background': '#000000',
        'editorLineNumber.foreground': '#737373',
        'editorLineNumber.activeForeground': fg,
        'editor.lineHighlightBackground': '#0F0F0F',
        'editorWidget.background': '#0A0A0A',
        'editorWidget.border': '#262626',
      },
    });
    return 'diffmaster-dark';
  }

  if (isCustom) {
    monaco.editor.defineTheme('diffmaster-light', {
      base: 'vs',
      inherit: true,
      rules: [{ token: '', foreground: cleanHex, background: 'FFFFFF' }],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': fontColor,
      },
    });
    return 'diffmaster-light';
  }

  return 'light';
}

export { monaco };
