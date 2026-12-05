import { detectLanguageFromFilename, isElectronEnv } from '@/lib/utils';
import type { LoadedFile } from '@/types/diff';

export const SUPPORTED_EXTENSIONS = [
  'txt', 'md', 'log',
  'php', 'js', 'ts', 'jsx', 'tsx', 'py', 'java', 'c', 'cpp', 'go',
  'html', 'css', 'scss', 'sql', 'yaml', 'yml', 'xml',
  'json', 'csv', 'tsv',
];

export function isSupportedExtension(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  return SUPPORTED_EXTENSIONS.includes(ext);
}

export async function readBrowserFile(file: File): Promise<LoadedFile> {
  const content = await file.text();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'txt';
  return {
    name: file.name,
    size: file.size,
    extension: ext,
    language: detectLanguageFromFilename(file.name),
    content,
  };
}

export async function openFileUnified(useNativeDialogs = true): Promise<LoadedFile | null> {
  if (isElectronEnv() && useNativeDialogs && window.electronAPI) {
    const res = await window.electronAPI.openFileDialog();
    if (!res) return null;
    const ext = res.name.split('.').pop()?.toLowerCase() ?? 'txt';
    return {
      name: res.name,
      path: res.path,
      size: res.size,
      extension: ext,
      language: detectLanguageFromFilename(res.name),
      content: res.content,
    };
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = SUPPORTED_EXTENSIONS.map((e) => `.${e}`).join(',');
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      resolve(await readBrowserFile(file));
    };
    input.click();
  });
}

export async function saveFileUnified(
  defaultName: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
  useNativeDialogs = true
): Promise<boolean> {
  if (isElectronEnv() && useNativeDialogs && window.electronAPI) {
    return window.electronAPI.saveFileDialog(defaultName, content);
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}
