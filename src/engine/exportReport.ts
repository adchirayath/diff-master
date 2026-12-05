import type { DiffStats, TextDiffResult } from '@/types/diff';

export interface ReportMetadata {
  originalFilename: string;
  modifiedFilename: string;
  date?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateTextSummaryReport(
  result: TextDiffResult,
  meta: ReportMetadata
): string {
  const date = meta.date ?? new Date().toLocaleString();
  const lines: string[] = [
    '============================================================',
    'DiffMaster Comparison Report',
    `Date: ${date}`,
    `Original: ${meta.originalFilename}`,
    `Modified: ${meta.modifiedFilename}`,
    `Added: ${result.stats.additions} | Removed: ${result.stats.deletions} | Modified: ${result.stats.modifications} | Unchanged: ${result.stats.unchanged}`,
    '============================================================',
    '',
  ];

  for (const row of result.unified) {
    const prefix = row.type === 'added' ? '+ ' : row.type === 'removed' ? '- ' : '  ';
    const ln = row.type === 'removed' ? row.leftLineNumber : row.rightLineNumber;
    lines.push(`${String(ln ?? '').padStart(4, ' ')} ${prefix}${row.text}`);
  }

  return lines.join('\n');
}

export function generateJsonReport(
  stats: DiffStats,
  changes: unknown,
  meta: ReportMetadata
): string {
  return JSON.stringify(
    {
      application: 'DiffMaster',
      generatedAt: meta.date ?? new Date().toISOString(),
      originalFilename: meta.originalFilename,
      modifiedFilename: meta.modifiedFilename,
      statistics: stats,
      differences: changes,
    },
    null,
    2
  );
}

export function generateHtmlReport(
  result: TextDiffResult,
  meta: ReportMetadata
): string {
  const date = meta.date ?? new Date().toLocaleString();
  const rowsHtml = result.sideBySide
    .map((row) => {
      const cls =
        row.type === 'added'
          ? 'bg-add'
          : row.type === 'removed'
          ? 'bg-del'
          : row.type === 'modified'
          ? 'bg-mod'
          : '';
      return `<tr class="${cls}">
        <td class="ln">${row.leftLineNumber ?? ''}</td>
        <td class="code">${escapeHtml(row.leftText)}</td>
        <td class="ln">${row.rightLineNumber ?? ''}</td>
        <td class="code">${escapeHtml(row.rightText)}</td>
      </tr>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>DiffMaster Report — ${escapeHtml(meta.originalFilename)} vs ${escapeHtml(meta.modifiedFilename)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 24px; color: #0f172a; background: #f8fafc; }
  .header { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px 22px; margin-bottom: 18px; }
  h1 { margin: 0 0 6px; font-size: 20px; }
  .meta { color: #475569; font-size: 13px; }
  .stats { display: flex; gap: 12px; margin-top: 12px; font-size: 13px; font-weight: 600; }
  .stat { padding: 4px 10px; border-radius: 6px; }
  .s-add { background: #dcfce7; color: #166534; }
  .s-del { background: #fee2e2; color: #991b1b; }
  .s-mod { background: #fef3c7; color: #92400e; }
  .s-unc { background: #f1f5f9; color: #334155; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e2e8f0; font-family: Consolas, monospace; font-size: 12px; }
  th { background: #f1f5f9; text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-family: sans-serif; font-size: 12px; }
  td { padding: 3px 8px; vertical-align: top; white-space: pre-wrap; word-break: break-all; border-bottom: 1px solid #f1f5f9; }
  td.ln { width: 45px; color: #94a3b8; text-align: right; user-select: none; border-right: 1px solid #e2e8f0; background: #f8fafc; }
  td.code { width: 45%; }
  tr.bg-add td.code:last-child { background: #dcfce7; }
  tr.bg-del td.code:nth-child(2) { background: #fee2e2; }
  tr.bg-mod td.code { background: #fef9c3; }
</style>
</head>
<body>
  <div class="header">
    <h1>DiffMaster Comparison Report</h1>
    <div class="meta">Date: ${escapeHtml(date)} &bull; Original: <strong>${escapeHtml(meta.originalFilename)}</strong> &bull; Modified: <strong>${escapeHtml(meta.modifiedFilename)}</strong></div>
    <div class="stats">
      <span class="stat s-add">Added: ${result.stats.additions}</span>
      <span class="stat s-del">Removed: ${result.stats.deletions}</span>
      <span class="stat s-mod">Modified: ${result.stats.modifications}</span>
      <span class="stat s-unc">Unchanged: ${result.stats.unchanged}</span>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th><th>${escapeHtml(meta.originalFilename)}</th>
        <th>#</th><th>${escapeHtml(meta.modifiedFilename)}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>
</body>
</html>`;
}
