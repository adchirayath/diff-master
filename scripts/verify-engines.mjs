import assert from 'node:assert/strict';
import esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';

// Bundle engine modules for Node verification
const outDir = path.resolve('.tmp-test');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [
    'src/engine/textDiff.ts',
    'src/engine/jsonDiff.ts',
    'src/engine/exportReport.ts',
  ],
  outdir: outDir,
  bundle: true,
  platform: 'node',
  format: 'esm',
  alias: {
    '@': path.resolve('src'),
  },
});

const { computeTextDiff, DEFAULT_DIFF_OPTIONS } = await import(
  new URL('../.tmp-test/textDiff.js', import.meta.url).href
);
const { computeJsonDiff, DEFAULT_JSON_OPTIONS, validateJson } = await import(
  new URL('../.tmp-test/jsonDiff.js', import.meta.url).href
);
const { generateHtmlReport, generateJsonReport, generateTextSummaryReport } = await import(
  new URL('../.tmp-test/exportReport.js', import.meta.url).href
);

// 1. Text Diff tests
const textRes = computeTextDiff(
  'Hello World\nLine Two\nLine Three',
  'hello world\nLine Two Updated\nLine Three\nLine Four',
  { ...DEFAULT_DIFF_OPTIONS, ignoreCase: false }
);
assert.equal(textRes.isIdentical, false);
assert.equal(textRes.stats.modifications, 2);
assert.equal(textRes.stats.additions, 1);
assert.equal(textRes.stats.unchanged, 1);

// 2. Normalization: ignoreCase + ignoreBlankLines + ignoreTrailingSpaces
const normRes = computeTextDiff(
  'Hello   \n\nWorld',
  'hello\nWORLD',
  {
    ...DEFAULT_DIFF_OPTIONS,
    ignoreCase: true,
    ignoreBlankLines: true,
    ignoreTrailingSpaces: true,
  }
);
assert.equal(normRes.isIdentical, true, 'Normalized texts should be identical');
// Ensure original text is preserved in rows
assert.equal(normRes.sideBySide[0].leftText, 'Hello   ');
assert.equal(normRes.sideBySide[0].rightText, 'hello');

// 3. JSON Diff tests (from prompt example)
const origJson = { name: 'Antony', role: 'Developer', skills: ['PHP', 'React'] };
const modJson = { name: 'Antony', role: 'Technical Lead', skills: ['PHP', 'React', 'Python'] };
const jsonRes = computeJsonDiff(origJson, modJson, DEFAULT_JSON_OPTIONS);
assert.equal(jsonRes.isIdentical, false);
assert.equal(jsonRes.stats.modifications, 1);
assert.equal(jsonRes.stats.additions, 1);
assert.equal(jsonRes.flatChanges[0].path, 'role');
assert.equal(jsonRes.flatChanges[0].oldValue, 'Developer');
assert.equal(jsonRes.flatChanges[0].newValue, 'Technical Lead');
assert.equal(jsonRes.flatChanges[1].path, 'skills[2]');
assert.equal(jsonRes.flatChanges[1].newValue, 'Python');

// 4. Invalid JSON handling
const invalid = validateJson('{ bad json }');
assert.equal(invalid.valid, false);
assert.ok(invalid.error);

// 5. Export reports
const html = generateHtmlReport(textRes, { originalFilename: 'a.txt', modifiedFilename: 'b.txt' });
assert.ok(html.includes('DiffMaster Comparison Report'));
const txt = generateTextSummaryReport(textRes, { originalFilename: 'a.txt', modifiedFilename: 'b.txt' });
assert.ok(txt.includes('DiffMaster Comparison Report'));
const jsonRep = generateJsonReport(textRes.stats, textRes.sideBySide, { originalFilename: 'a.txt', modifiedFilename: 'b.txt' });
assert.ok(JSON.parse(jsonRep).application === 'DiffMaster');

fs.rmSync(outDir, { recursive: true, force: true });
console.log('All DiffMaster engine verification tests passed!');
