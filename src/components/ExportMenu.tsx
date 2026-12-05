import React, { useState } from 'react';
import { Download, Copy, Check, FileCode, FileText, FileJson, Globe } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { TextDiffResult } from '@/types/diff';
import {
  generateHtmlReport,
  generateJsonReport,
  generateTextSummaryReport,
} from '@/engine/exportReport';
import { saveFileUnified } from '@/services/fileService';
import { useApp } from '@/context/AppContext';

interface ExportMenuProps {
  result: TextDiffResult | null;
  originalText: string;
  modifiedText: string;
  originalFilename?: string;
  modifiedFilename?: string;
}

export const ExportMenu: React.FC<ExportMenuProps> = ({
  result,
  originalText,
  modifiedText,
  originalFilename = 'original.txt',
  modifiedFilename = 'modified.txt',
}) => {
  const { settings } = useApp();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result.unifiedPatch);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    setOpen(false);
  };

  const handleDownloadUnified = async () => {
    await saveFileUnified('comparison.diff', result.unifiedPatch, 'text/plain;charset=utf-8', settings.useNativeDialogs);
    setOpen(false);
  };

  const handleDownloadHtml = async () => {
    const html = generateHtmlReport(result, { originalFilename, modifiedFilename });
    await saveFileUnified('diffmaster-report.html', html, 'text/html;charset=utf-8', settings.useNativeDialogs);
    setOpen(false);
  };

  const handleDownloadJson = async () => {
    const json = generateJsonReport(result.stats, result.sideBySide.filter((r) => r.type !== 'unchanged'), {
      originalFilename,
      modifiedFilename,
    });
    await saveFileUnified('diffmaster-report.json', json, 'application/json;charset=utf-8', settings.useNativeDialogs);
    setOpen(false);
  };

  const handleDownloadTxt = async () => {
    const txt = generateTextSummaryReport(result, { originalFilename, modifiedFilename });
    await saveFileUnified('diffmaster-report.txt', txt, 'text/plain;charset=utf-8', settings.useNativeDialogs);
    setOpen(false);
  };

  const handleSaveOriginal = async () => {
    await saveFileUnified(originalFilename, originalText, 'text/plain;charset=utf-8', settings.useNativeDialogs);
    setOpen(false);
  };

  const handleSaveModified = async () => {
    await saveFileUnified(modifiedFilename, modifiedText, 'text/plain;charset=utf-8', settings.useNativeDialogs);
    setOpen(false);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5">
        <Button variant="default" size="sm" onClick={handleCopy}>
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy Diff'}</span>
        </Button>
        <Button variant="default" size="sm" onClick={() => setOpen((o) => !o)}>
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </Button>
      </div>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1.5 z-40 w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-lg p-1.5 text-xs">
            <button
              type="button"
              onClick={handleDownloadUnified}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <FileCode className="w-3.5 h-3.5 text-sky-500" />
              Download Unified Diff (.diff)
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-500" />
              Download HTML Report (.html)
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-amber-500" />
              Download JSON Report (.json)
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              Export Summary (.txt)
            </button>
            <div className="my-1 border-t border-[var(--border-subtle)]" />
            <button
              type="button"
              onClick={handleSaveOriginal}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              Save Original Content
            </button>
            <button
              type="button"
              onClick={handleSaveModified}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              Save Modified Content
            </button>
          </div>
        </>
      )}
    </div>
  );
};
