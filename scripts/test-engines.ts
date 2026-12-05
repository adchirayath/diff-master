import assert from 'node:assert/strict';
import { computeTextDiff, DEFAULT_DIFF_OPTIONS } from '../src/engine/textDiff';
import { computeJsonDiff, DEFAULT_JSON_OPTIONS, validateJson, formatJsonString, minifyJsonString } from '../src/engine/jsonDiff';

// 1. Text Diff: basic line additions, deletions, modifications
const t1 = computeTextDiff('a\nb\nc', 'a\nb2\nc\nd', DEFAULT_DIFF_OPTIONS);
assert.equal(t1.stats.modifications, 1);
assert.equal(t1.stats.additions, 1);
assert.equal(t1.stats.deletions, 0);
assert.equal(t1.stats.unchanged, 2);
assert.equal(t1.isIdentical, false);

// 2. Text Diff: ignoreCase & ignoreWhitespace non-destructive
const t2 = computeTextDiff('  Hello World  ', 'hello world', {
  ...DEFAULT_DIFF_OPTIONS,
  ignoreCase: true,
  trimWhitespace: true,
});
assert.equal(t2.isIdentical, true);
assert.equal(t2.sideBySide[0].leftText, '  Hello World  ');
assert.equal(t2.sideBySide[0].rightText, 'hello world');

// 3. Text Diff: ignoreBlankLines
const t3 = computeTextDiff('line1\n\nline2', 'line1\nline2', {
  ...DEFAULT_DIFF_OPTIONS,
  ignoreBlankLines: true,
});
assert.equal(t3.isIdentical, true);

// 4. Text Diff: showUnchangedLines = false
const t4 = computeTextDiff('same\nold\nsame2', 'same\nnew\nsame2', {
  ...DEFAULT_DIFF_OPTIONS,
  showUnchangedLines: false,
});
assert.equal(t4.sideBySide.length, 1);
assert.equal(t4.sideBySide[0].type, 'modified');

// 5. JSON Diff: prompt example
const jLeft = { name: 'Antony', role: 'Developer', skills: ['PHP', 'React'] };
const jRight = { name: 'Antony', role: 'Technical Lead', skills: ['PHP', 'React', 'Python'] };
const jRes = computeJsonDiff(jLeft, jRight, DEFAULT_JSON_OPTIONS);
assert.equal(jRes.stats.modifications, 1);
assert.equal(jRes.stats.additions, 1);
assert.equal(jRes.stats.deletions, 0);
assert.equal(jRes.flatChanges[0].path, 'role');
assert.equal(jRes.flatChanges[1].path, 'skills[2]');
assert.equal(jRes.flatChanges[1].newValue, 'Python');

// 6. JSON Diff: ignoreKeyOrder
const jOrder = computeJsonDiff({ b: 2, a: 1 }, { a: 1, b: 2 }, { ...DEFAULT_JSON_OPTIONS, ignoreKeyOrder: true });
assert.equal(jOrder.isIdentical, true);

// 7. JSON validation, format, minify
assert.equal(validateJson('{ bad json').valid, false);
assert.equal(validateJson('{"a":1}').valid, true);
assert.equal(minifyJsonString('{ "b": 2, "a": 1 }', true), '{"a":1,"b":2}');
assert.ok(formatJsonString('{"a":1}', 2).includes('\n'));

console.log('ALL_ENGINE_TESTS_PASSED');
