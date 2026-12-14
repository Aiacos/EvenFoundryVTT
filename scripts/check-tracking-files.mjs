#!/usr/bin/env node
/**
 * CI gate for CLAUDE.md P12 / constitution XII: the living tracking files stay simple.
 *
 * For TODO.md, SECURITY.md, CHANGELOG.md and STATUS.md (repo root):
 * - the file exists;
 * - every `##` heading starts with an icon of the P11 map (read from CLAUDE.md);
 * - in TODO.md and CHANGELOG.md every list item is a checkbox (`- [ ]` / `- [x]`);
 * - every checkbox item carries a reference: a Markdown link, a code path in backticks, or an
 *   ADR / `§` / `#NN` / `Tnnn` mention (on the item line or its indented continuation);
 * - in STATUS.md every progress bar is 20 cells of `█` / `░` followed by `NN% (done/total)`, the
 *   percentage is `round(done / total × 100)` and the filled cells are `round(NN / 5)`; the file
 *   has at least one bar.
 *
 * Usage: node scripts/check-tracking-files.mjs [repo root]
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? '.';
const FILES = ['TODO.md', 'SECURITY.md', 'CHANGELOG.md', 'STATUS.md'];
const CHECKBOX_ONLY = new Set(['TODO.md', 'CHANGELOG.md']);
const BAR_CELLS = 20;
/** Anything drawn with bar glyphs, so a malformed bar is caught instead of skipped. */
const BAR_GLYPHS = /[█░]{2,}/;
const BAR = /`([█░]+)`\s+(\d+)%\s+\((\d+)\/(\d+)\)/;
const REFERENCE = /\]\(|`[^`]*[/.][^`]*`|ADR-\d{4}|§\s?\d|#\d+|\bT\d{3}\b/;

let failures = 0;
const fail = (file, line, message) => {
  console.error(`::error file=${file},line=${line}::${message}`);
  failures++;
};

/** A STATUS.md bar must agree with the numbers printed beside it. */
function checkBar(file, n, text) {
  const bar = BAR.exec(text);
  if (bar === null) {
    fail(file, n, 'progress bar must read `████░░…` NN% (done/total)');
    return;
  }
  const [, cells, percentText, doneText, totalText] = bar;
  const [percent, done, total] = [Number(percentText), Number(doneText), Number(totalText)];
  if (cells.length !== BAR_CELLS) fail(file, n, `progress bar must have ${BAR_CELLS} cells`);
  if (total === 0 || done > total) fail(file, n, `impossible count ${done}/${total}`);
  else if (percent !== Math.round((done / total) * 100))
    fail(file, n, `${done}/${total} is ${Math.round((done / total) * 100)}%, not ${percent}%`);
  const filled = cells.indexOf('░') === -1 ? cells.length : cells.indexOf('░');
  if (cells.slice(filled).includes('█')) fail(file, n, 'filled cells must come first');
  if (filled !== Math.round(percent / 5))
    fail(file, n, `${percent}% is ${Math.round(percent / 5)} filled cells, not ${filled}`);
}

// Icons of the canonical map: the second and fourth cells of each row of the P11 table.
const claude = readFileSync(join(root, 'CLAUDE.md'), 'utf8');
const table = claude.slice(claude.indexOf('### P11'), claude.indexOf('### P12'));
const icons = new Set();
for (const row of table.split('\n').filter((l) => l.startsWith('|'))) {
  const cells = row.split('|').map((c) => c.trim());
  for (const cell of [cells[2], cells[4]]) if (cell && !/^[-\w\s/()]*$/.test(cell)) icons.add(cell);
}

for (const file of FILES) {
  const path = join(root, file);
  if (!existsSync(path)) {
    fail(file, 1, `${file} is missing (CLAUDE.md P12)`);
    continue;
  }
  const lines = readFileSync(path, 'utf8').split('\n');
  if (file === 'STATUS.md' && !lines.some((l) => BAR.test(l))) {
    fail(file, 1, 'STATUS.md needs at least one progress bar');
  }
  lines.forEach((text, i) => {
    const n = i + 1;
    if (file === 'STATUS.md' && BAR_GLYPHS.test(text)) checkBar(file, n, text);
    if (text.startsWith('## ')) {
      const heading = text.slice(3);
      if (![...icons].some((icon) => heading.startsWith(icon))) {
        fail(file, n, `heading "${heading}" must start with a P11 icon`);
      }
      return;
    }
    const item = /^- (.*)$/.exec(text);
    if (item === null) return;
    const checkbox = /^\[( |x)\] /.test(item[1]);
    if (CHECKBOX_ONLY.has(file) && !checkbox) fail(file, n, 'list items must be checkboxes');
    if (!checkbox) return;
    let block = text;
    for (let j = i + 1; j < lines.length && /^\s{2,}\S/.test(lines[j]); j++) block += lines[j];
    if (!REFERENCE.test(block))
      fail(file, n, 'checkbox item needs a reference (link, path, ADR, §, #PR, Tnnn)');
  });
}

if (failures > 0) process.exit(1);
console.log(`tracking files OK (${FILES.join(', ')})`);
