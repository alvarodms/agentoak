#!/usr/bin/env node
'use strict';

// C321: dialogue width lint. Measures every display line of `.string` text in
// FONT_NORMAL pixels (widths from gFontNormalLatinGlyphWidths in src/fonts.c,
// glyph bytes from charmap.txt) and fails on any line wider than 208px
// (the 26-tile battle message window; the field box is 27 tiles).
//
// Usage:
//   node scripts/check_text_width.cjs <file.inc> [...]   check all text in files
//   node scripts/check_text_width.cjs --diff             only text blocks with an
//       added .string line vs HEAD under data/, plus untracked data/**/*.inc
//   node scripts/check_text_width.cjs --pages            lost-line lint (below), every
//       text block under data/maps, data/scripts and data/text
//   node scripts/check_text_width.cjs --selftest
//
// Lost lines (C454): the message window shows two lines, and \n moves the cursor down
// one line without scrolling. So a second \n in one page (up to the next \p or $) draws
// its line below the window, where nobody sees it. \l scrolls and leaves the cursor on
// the bottom line, so it is always safe and never makes room for another \n.
// A text with no $ fails too: the game keeps printing into the next label's text.

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MAX_WIDTH = 208;
const MAX_LINES = 2;
// Text drawn in a window taller than two lines.
const TALL_WINDOWS = [
  {
    label: /^BattleFrontier_Lounge7_Text_\w+Desc$/,
    lines: 3,
    reason: 'sBattleFrontierTutor_WindowTemplate (src/field_specials.c) is 6 tiles = 3 lines of 16px',
  },
];
const PAGE_DIRS = ['data/maps', 'data/scripts', 'data/text'];
const MIN_BLOCKS = 8000; // floor: catches a broken parser, not text being removed
const PLACEHOLDER_WIDTHS = { PLAYER: 42, RIVAL: 42, KUN: 0, STR_VAR_1: 60, STR_VAR_2: 60, STR_VAR_3: 60 };

// --- glyph tables ----------------------------------------------------------
const widths = (() => {
  const src = fs.readFileSync(path.join(ROOT, 'src/fonts.c'), 'utf8');
  const m = src.match(/gFontNormalLatinGlyphWidths\[\]\s*=\s*\{([^}]*)\}/);
  if (!m) throw new Error('gFontNormalLatinGlyphWidths not found in src/fonts.c');
  return m[1].split(',').map(s => parseInt(s, 10)).filter(n => !isNaN(n)).slice(0, 256);
})();

const charBytes = new Map();  // 'c' -> byte
const namedBytes = new Map(); // NAME -> [bytes]
for (const line of fs.readFileSync(path.join(ROOT, 'charmap.txt'), 'utf8').split('\n')) {
  let m = line.match(/^'((?:\\.|[^'])+)'\s*=\s*([0-9A-Fa-f]{2})\b/);
  if (m) {
    const ch = /^\\[^nlp]$/.test(m[1]) ? m[1][1] : m[1];
    if (!charBytes.has(ch)) charBytes.set(ch, parseInt(m[2], 16));
    continue;
  }
  m = line.match(/^([A-Z0-9_]+)\s*=\s*((?:[0-9A-Fa-f]{2}\s*)+)/);
  if (m && !namedBytes.has(m[1])) namedBytes.set(m[1], m[2].trim().split(/\s+/).map(h => parseInt(h, 16)));
}

// --- measuring -------------------------------------------------------------
const warnings = new Set();
const END = '$';

// Splits one text block (its .string parts) into display lines: [{ text, width, lineNo, end }]
// end: the break that ended the line, 'n' | 'l' | 'p' | '$' ('$' too if the text just stops)
function measure(parts, where) {
  const lines = [];
  let cur = '', w = 0, lineNo = 0, fresh = true;
  const flush = end => { lines.push({ text: cur, width: w, lineNo, end }); cur = ''; w = 0; fresh = true; };
  for (const part of parts) {
    const text = part.text;
    for (let i = 0; i < text.length; i++) {
      if (fresh) { lineNo = part.lineNo; fresh = false; }
      const c = text[i];
      if (c === END) { flush(END); return lines; }
      if (c === '\\' && i + 1 < text.length) {
        const e = text[++i];
        if ('nlp'.includes(e)) { flush(e); continue; }
        const b = charBytes.get(e);
        if (b === undefined) warnings.add(`${where}: unknown escape \\${e}`);
        else { w += widths[b]; cur += e; }
        continue;
      }
      if (c === '{') {
        const end = text.indexOf('}', i);
        const token = text.slice(i + 1, end).trim();
        const name = token.split(/\s+/)[0];
        i = end;
        cur += `{${token}}`;
        if (name in PLACEHOLDER_WIDTHS) { w += PLACEHOLDER_WIDTHS[name]; continue; }
        const bytes = namedBytes.get(name);
        if (bytes && bytes[0] === 0xFC) continue; // control code (color, pause, ...): no width
        if (bytes && bytes[0] !== 0xFD) { for (const b of bytes) w += widths[b]; continue; }
        warnings.add(`${where}: {${token}} counted as 0px`);
        continue;
      }
      const b = charBytes.get(c);
      if (b === undefined) { warnings.add(`${where}: non-charmap character '${c}'`); continue; }
      w += widths[b];
      cur += c;
    }
  }
  if (!fresh) flush(END);
  return lines;
}

// The display lines of one text block that are drawn below a window of maxLines lines.
function lostLines(parts, where, maxLines = MAX_LINES) {
  const lost = [];
  let row = 1; // the window line the cursor is on
  for (const ln of measure(parts, where)) {
    if (row > maxLines) lost.push(ln);
    if (ln.end === 'n') row++;
    else if (ln.end === 'p') row = 1;
  }
  return lost;
}

const isTerminated = parts => parts.some(pt => pt.text.includes(END));
const windowLines = label => (TALL_WINDOWS.find(t => t.label.test(label)) || { lines: MAX_LINES }).lines;

// Returns [{ label, startLine, parts: [{ lineNo, text }] }] for every run of .string lines.
function textBlocks(file) {
  const blocks = [];
  let label = '?', block = null;
  fs.readFileSync(file, 'utf8').split('\n').forEach((raw, idx) => {
    const lm = raw.match(/^([A-Za-z_][A-Za-z0-9_]*)::?/);
    if (lm) label = lm[1];
    const sm = raw.match(/^\s*\.string\s+"((?:\\.|[^"\\])*)"/);
    if (!sm) { block = null; return; }
    if (!block) { block = { label, startLine: idx + 1, parts: [] }; blocks.push(block); }
    block.parts.push({ lineNo: idx + 1, text: sm[1] });
  });
  return blocks;
}

// --- lost lines ------------------------------------------------------------
function incFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return incFiles(p);
    return e.name.endsWith('.inc') ? [p] : [];
  });
}

function checkPages() {
  let blocks = 0, lost = 0, unterminated = 0;
  const labels = new Set(), files = new Set();
  for (const abs of PAGE_DIRS.flatMap(d => incFiles(path.join(ROOT, d))).sort()) {
    const file = path.relative(ROOT, abs);
    for (const blk of textBlocks(abs)) {
      blocks++;
      if (!isTerminated(blk.parts)) {
        unterminated++;
        console.log(`${file}:${blk.startLine} ${blk.label} has no $: it runs on into the next text`);
      }
      for (const ln of lostLines(blk.parts, `${file}:${blk.startLine} ${blk.label}`, windowLines(blk.label))) {
        lost++;
        labels.add(`${file} ${blk.label}`);
        files.add(file);
        console.log(`${file}:${ln.lineNo} ${blk.label} "${ln.text}" is drawn below the window`);
      }
    }
  }
  if (blocks < MIN_BLOCKS) {
    console.log(`check_text_width --pages: only ${blocks} text blocks found (< ${MIN_BLOCKS}): parser broke?`);
    process.exit(1);
  }
  if (unterminated) console.log(`check_text_width --pages: ${unterminated} text(s) without a final $`);
  if (lost) {
    console.log(`check_text_width --pages: ${lost} lost line(s) in ${labels.size} label(s), ${files.size} file(s). ` +
      'Only the first break of a page may be \\n; use \\l or \\p after it.');
  }
  if (lost || unterminated) process.exit(1);
  console.log(`check_text_width --pages: ${blocks} text blocks, 0 lost lines`);
}

function selftest() {
  const DESC = 'BattleFrontier_Lounge7_Text_PlantedDesc';
  const cases = [ // [label, text, lines lost]
    ['Planted', 'a\\nb\\nc$', 'c'],
    ['Planted', 'a\\nb\\lc\\nd$', 'd'],
    ['Planted', 'a\\nb\\lc\\ld$', ''],
    ['Planted', 'a\\nb\\pc\\nd$', ''],
    [DESC, 'a\\nb\\nc$', ''],
    [DESC, 'a\\nb\\nc\\nd$', 'd'],
  ];
  for (const [label, text, want] of cases) {
    const got = lostLines([{ lineNo: 1, text }], label, windowLines(label)).map(l => l.text).join();
    if (got !== want) {
      console.error(`check_text_width: selftest FAILED: ${label} "${text}" lost [${got}], expected [${want}]`);
      process.exit(1);
    }
  }
  if (isTerminated([{ text: 'a\\n' }, { text: 'b' }]) || !isTerminated([{ text: 'a\\n' }, { text: 'b$' }])) {
    console.error('check_text_width: selftest FAILED: a text without $ was not told apart');
    process.exit(1);
  }
  console.log('check_text_width: selftest OK');
}

// --- file selection --------------------------------------------------------
function main() {
  const git = cmd => execSync(cmd, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
  const args = process.argv.slice(2);
  const targets = new Map(); // file -> Set(added line numbers), or null for "every block"
  if (args.includes('--diff')) {
    let file = null;
    for (const line of git('git diff -U0 --relative HEAD -- data/').split('\n')) {
      if (line.startsWith('+++ ')) { file = line === '+++ /dev/null' ? null : line.slice(6); continue; }
      const hm = line.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/);
      if (hm && file && file.endsWith('.inc')) {
        const start = +hm[1], count = hm[2] === undefined ? 1 : +hm[2];
        if (!targets.has(file)) targets.set(file, new Set());
        for (let n = start; n < start + count; n++) targets.get(file).add(n);
      }
    }
    for (const f of git('git ls-files --others --exclude-standard -- data/').split('\n'))
      if (f.endsWith('.inc')) targets.set(f, null);
  } else {
    for (const f of args) targets.set(path.relative(ROOT, path.resolve(f)), null);
  }

  // --- run -------------------------------------------------------------------
  let failures = 0, checked = 0, widest = { width: 0 };
  for (const [file, added] of targets) {
    const abs = path.join(ROOT, file);
    if (!fs.existsSync(abs)) continue;
    for (const blk of textBlocks(abs)) {
      if (added && !blk.parts.some(pt => added.has(pt.lineNo))) continue;
      checked++;
      for (const ln of measure(blk.parts, `${file}:${blk.startLine} ${blk.label}`)) {
        if (ln.width > widest.width) widest = { ...ln, file, label: blk.label };
        if (ln.width <= MAX_WIDTH) continue;
        failures++;
        console.log(`${file}:${ln.lineNo} ${blk.label} "${ln.text}" = ${ln.width}px`);
      }
    }
  }
  for (const w of warnings) console.log(`warning: ${w}`);
  console.log(`check_text_width: ${checked} text block(s) checked` +
    (widest.file ? `; widest line ${widest.width}px (${widest.file}:${widest.lineNo} "${widest.text}")` : ''));
  if (failures) {
    console.log(`check_text_width: ${failures} line(s) wider than ${MAX_WIDTH}px`);
    process.exit(1);
  }
}

// C405: measure/lostLines/MAX_WIDTH are shared with new_beat.cjs (scaffold-time text lint).
module.exports = { measure, lostLines, MAX_WIDTH };

if (require.main === module) {
  if (process.argv.includes('--selftest')) selftest();
  else if (process.argv.includes('--pages')) checkPages();
  else main();
}
