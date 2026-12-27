#!/usr/bin/env node
'use strict';

// Scene text report (C450, first half of tech-debt 435; report-only, NOT in check_all).
//
// How much does each of our scenes talk? For every script label in scripts/data/scene_releases.json
// (plus any labels given on the command line) this walks the script and counts, on its wordiest path:
//   boxes    msgbox / message* commands
//   pages    1 per box plus 1 per \p in its text
//   presses  A-presses: pages plus 1 per \l
// Sorted by pages, wordiest first. "text in" is the last script label on that path that shows a box.
//
// The walk follows goto*, call*, case, return and fall-through into the next label, and takes the
// branch with the most pages (then presses). It does not know which flags can be set together, so
// treat a number as an upper bound: a dispatcher shows its wordiest state, and a scene behind one
// needs its own label on the command line. A command is visited once per path, so a loop counts once.
// trainerbattle intro/defeat text and its after-battle script, item-received boxes (giveitem) and text
// drawn by C specials are not counted. Both sides of a .if are walked.
//
// Labels resolve over data/maps/*/scripts.inc, data/scripts/*.inc, data/text/*.inc and
// data/event_scripts.s, with the data-script macros of asm/macros/event_macros.inc expanded.
// Any label that does not resolve is printed under UNRESOLVED: its row is then too low.
//
// Usage: node scripts/report_scene_boxes.cjs [Label ...]
//        node scripts/report_scene_boxes.cjs --only Label ...   just these labels
//        node scripts/report_scene_boxes.cjs --selftest
//        (run by `make report_scene_boxes`)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RELEASES = path.join(__dirname, 'data/scene_releases.json');

// --- reading ---------------------------------------------------------------

// Drops an `@ comment`, but not an @ inside a string or a macro's \@ counter.
function stripComment(line) {
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"' && line[i - 1] !== '\\') quoted = !quoted;
    else if (line[i] === '@' && !quoted && line[i - 1] !== '\\') return line.slice(0, i);
  }
  return line;
}

const splitArgs = (s) => (s.trim() ? s.split(',').map((a) => a.trim()) : []);

// name -> { params: [{ name, def }], body: [line] }
function parseMacros(text) {
  const macros = new Map();
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.includes('.macro') || !cur ? stripComment(raw) : raw;
    const m = line.match(/^\s*\.macro\s+(\w+)\s*(.*)$/);
    if (m) {
      const params = splitArgs(m[2]).map((p) => {
        const [, name, def] = p.match(/^(\w+)(?::req|=(.*))?$/) || [null, p, undefined];
        return { name, def: def || '' };
      });
      cur = { params, body: [] };
      macros.set(m[1], cur);
    } else if (/^\s*\.endm\b/.test(line)) cur = null;
    else if (cur) cur.body.push(raw);
  }
  return macros;
}

let expansions = 0;
function expand(line, macros, out) {
  const m = line.match(/^\s*(\w+)\b\s*(.*)$/);
  const macro = m && macros.get(m[1]);
  if (!macro) { out.push(line); return; }
  const id = expansions++;
  const args = splitArgs(m[2]);
  for (const raw of macro.body) {
    let s = stripComment(raw);
    macro.params.forEach((p, i) => { s = s.replace(new RegExp(`\\\\${p.name}\\b`, 'g'), () => args[i] || p.def); });
    expand(s.replace(/\\@/g, String(id)), macros, out);
  }
}

// [text of a file, ...] -> { code: [{ cmd, args } | { label }], at: label -> index, texts: label -> string }
// One command list for all files; each file ends in { cmd: 'eof' } so nothing falls into the next one.
function load(files, macros = new Map()) {
  const code = [];
  const at = new Map();
  const texts = new Map();
  for (const file of files) {
    let labels = []; // labels directly above the current line
    let text = null; // labels owning the .string lines being read
    const lines = [];
    for (const raw of file.split('\n')) {
      const s = stripComment(raw);
      if (s.trim()) expand(s, macros, lines);
    }
    for (const line of lines) {
      const l = line.match(/^\s*([.\w]+)::?\s*$/);
      if (l) {
        if (text) { text = null; labels = []; }
        labels.push(l[1]);
        if (!at.has(l[1])) { at.set(l[1], code.length); code.push({ label: l[1] }); }
        continue;
      }
      const str = line.match(/^\s*\.string\s+"(.*)"\s*$/);
      if (str) {
        if (!text) text = labels;
        for (const t of text) texts.set(t, (texts.get(t) || '') + str[1]);
        continue;
      }
      text = null;
      labels = [];
      const c = line.match(/^\s*([.\w]+)\b\s*(.*)$/);
      if (c) code.push({ cmd: c[1], args: splitArgs(c[2]) });
    }
    code.push({ cmd: 'eof', args: [] });
  }
  return { code, at, texts };
}

// --- counting --------------------------------------------------------------

function measureText(text) {
  const body = text.split('$')[0];
  const pages = 1 + (body.match(/\\p/g) || []).length;
  return { boxes: 1, pages, presses: pages + (body.match(/\\l/g) || []).length };
}

const ZERO = { boxes: 0, pages: 0, presses: 0, where: null };
const add = (a, b) => a && b && {
  boxes: a.boxes + b.boxes, pages: a.pages + b.pages, presses: a.presses + b.presses, where: b.where || a.where };
const more = (a, b) => {
  if (!a || !b) return a || b;
  return b.pages > a.pages || (b.pages === a.pages && b.presses > a.presses) ? b : a;
};

const TEXT_CMDS = new Set(['msgbox', 'message', 'messageautoscroll', 'messageinstant']);
const STOP = new Set(['end', 'eof', 'gotonative', 'gotopostbattlescript', 'gotobeatenscript', 'returnram', 'endram']);
const MAX_VISITS = 200000;

// Wordiest path from `root` -> { boxes, pages, presses, where, unresolved: [..] }, or null for an unknown root.
// walk() returns two paths, since a called script may `return` to its caller or `end` everything:
// { ret, end }, each a count or null when no path gets there.
function countScene(db, root) {
  if (!db.at.has(root)) return null;
  const { code, at, texts } = db;
  const unresolved = new Set();
  const memo = new Map();
  const onPath = new Set();
  let visits = 0;

  const jump = (label) => {
    if (at.has(label)) return walk(at.get(label));
    unresolved.add(label);
    return { value: { ret: null, end: ZERO }, cut: Infinity };
  };

  // cut: how far up the path a loop was closed (its index in `order`); a value that depends on an open
  // loop is only true on this path, so it is not remembered.
  function walk(i) {
    if (memo.has(i)) return { value: memo.get(i), cut: Infinity };
    if (onPath.has(i)) return { value: { ret: null, end: ZERO }, cut: i };
    if (++visits > MAX_VISITS) throw new Error(`${root}: gave up after ${MAX_VISITS} commands`);
    onPath.add(i);
    const cuts = new Set();
    const see = (r) => { if (r.cut instanceof Set) r.cut.forEach((c) => cuts.add(c)); else if (r.cut !== Infinity) cuts.add(r.cut); return r.value; };
    const { cmd, args, label } = code[i];
    const next = () => see(walk(i + 1));
    let value;
    if (label) value = next();
    else if (cmd === 'return') value = { ret: ZERO, end: null };
    else if (STOP.has(cmd)) value = { ret: null, end: ZERO };
    else if (cmd === 'goto') value = see(jump(args[0]));
    else if (/^goto_if|^case$/.test(cmd)) {
      const to = see(jump(args[args.length - 1]));
      const on = next();
      value = { ret: more(on.ret, to.ret), end: more(on.end, to.end) };
    } else if (cmd === 'call' || /^call_if/.test(cmd)) {
      const sub = see(jump(args[args.length - 1]));
      const on = next();
      value = { ret: add(sub.ret, on.ret), end: more(add(sub.ret, on.end), sub.end) };
      if (cmd !== 'call') value = { ret: more(on.ret, value.ret), end: more(on.end, value.end) };
    } else if (TEXT_CMDS.has(cmd)) {
      const on = next();
      let box = ZERO;
      if (texts.has(args[0])) box = { ...measureText(texts.get(args[0])), where: null };
      else if (args[0] !== '0x0' && args[0] !== 'NULL') { unresolved.add(args[0]); box = { boxes: 1, pages: 1, presses: 1, where: null }; }
      box = { ...box, where: owner(i) };
      value = { ret: add(box, on.ret), end: add(box, on.end) };
    } else value = next();
    onPath.delete(i);
    cuts.delete(i);
    if (cuts.size === 0) memo.set(i, value);
    return { value, cut: cuts.size ? cuts : Infinity };
  }

  function owner(i) {
    while (i >= 0 && (!code[i].label || code[i].label.startsWith('.L'))) i--;
    return i >= 0 ? code[i].label : null;
  }

  const { ret, end } = walk(at.get(root)).value;
  return { ...(more(end, ret) || ZERO), unresolved: [...unresolved].sort() };
}

// --- report ----------------------------------------------------------------

function readRepo() {
  const files = [];
  const maps = path.join(ROOT, 'data/maps');
  for (const d of fs.readdirSync(maps).sort()) {
    const f = path.join(maps, d, 'scripts.inc');
    if (fs.existsSync(f)) files.push(f);
  }
  for (const dir of ['data/scripts', 'data/text']) {
    for (const f of fs.readdirSync(path.join(ROOT, dir)).sort()) if (f.endsWith('.inc')) files.push(path.join(ROOT, dir, f));
  }
  files.push(path.join(ROOT, 'data/event_scripts.s'));
  const macros = parseMacros(fs.readFileSync(path.join(ROOT, 'asm/macros/event_macros.inc'), 'utf8'));
  return load(files.map((f) => fs.readFileSync(f, 'utf8')), macros);
}

// "Map x,y VAR n Label" -> Label (always the last word)
const sceneLabels = (rows) => [...new Set(rows.map((r) => r.scene.trim().split(/\s+/).pop()))];

function rowsFor(db, labels) {
  return labels.map((label) => ({ label, count: countScene(db, label) }))
    .sort((a, b) => (b.count ? b.count.pages : -1) - (a.count ? a.count.pages : -1)
      || (b.count ? b.count.presses : 0) - (a.count ? a.count.presses : 0) || a.label.localeCompare(b.label));
}

function report(argv) {
  const only = argv.includes('--only');
  const extra = argv.filter((a) => a !== '--only');
  const bad = extra.filter((a) => a.startsWith('-'));
  if (bad.length || (only && !extra.length)) {
    console.error(`usage: node scripts/report_scene_boxes.cjs [--selftest] [--only] [Label ...]${bad.length ? ` (unknown: ${bad.join(' ')})` : ''}`);
    return 2;
  }
  const scenes = only ? [] : sceneLabels(JSON.parse(fs.readFileSync(RELEASES, 'utf8')));
  const db = readRepo();
  const rows = rowsFor(db, [...new Set([...scenes, ...extra])]);
  console.log('pages boxes presses  scene  (text in)');
  for (const { label, count } of rows) {
    if (!count) continue;
    const at = count.where && count.where !== label ? `  (${count.where})` : '';
    console.log(`${String(count.pages).padStart(5)} ${String(count.boxes).padStart(5)} ${String(count.presses).padStart(7)}  ${label}${at}`);
  }
  const lost = rows.flatMap(({ label, count }) => (count ? count.unresolved.map((u) => `${u}  (from ${label})`) : [`${label}  (scene label)`]));
  console.log(lost.length ? `\nUNRESOLVED (${lost.length}):\n  ${lost.join('\n  ')}` : '\nUNRESOLVED: none');
  console.log(`report_scene_boxes: ${rows.length} scripts, wordiest path each (report-only)`);
  return 0;
}

// --- selftest --------------------------------------------------------------

function selftest() {
  const macros = parseMacros('\t.macro TwoState flag:req, a:req, b:req @ note\n\tgoto_if_set \\flag, .Lb_\\@\n\tmsgbox \\a, MSGBOX_DEFAULT\n\tend\n.Lb_\\@:\n\tmsgbox \\b, MSGBOX_DEFAULT\n\tend\n\t.endm\n');
  const db = load([`
Branch::
	lock
	goto_if_set FLAG_A, Branch_Long @ a comment
	msgbox T_One, MSGBOX_DEFAULT
	release
	end
Branch_Long:
	msgbox T_One, MSGBOX_DEFAULT
	msgbox T_Mixed, MSGBOX_DEFAULT
	release
	end
Loop::
	msgbox T_One, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Loop
	msgbox T_One
	end
LoopTail::
	msgbox T_One
	goto_if_set FLAG_A, LoopTail_Out
	goto LoopTail
LoopTail_Out:
	msgbox T_Mixed
	end
Caller::
	call Sub
	msgbox T_One
	end
Sub:
	msgbox T_Mixed
	return
MaybeEnds::
	call_if_set FLAG_A, SubEnds
	msgbox T_One
	msgbox T_One
	msgbox T_One
	end
SubEnds:
	goto_if_unset FLAG_B, SubBack
	msgbox T_Mixed
	end
SubBack:
	return
Switch::
	switch VAR_RESULT
	case 0, Branch
	case 1, Branch_Long
	msgbox T_One
	end
Falls::
	setvar VAR_TEMP_1, 1
FallsInto:
	msgbox T_Mixed
	end
Silent::
	playse SE_SHINY
	end
Lost::
	msgbox T_Missing
	goto NoSuchLabel
Macro::
	TwoState FLAG_A, T_One, T_Mixed
T_One:
	.string "One @ page.$"
T_Mixed:
	.string "First page.\\n"
	.string "Two lines.\\l"
	.string "Three.\\p"
	.string "Second page.$"
`, 'Second::\n\tmsgbox T_One\n'], macros);
  // T_One: 1 page, 1 press. T_Mixed: 1 \p + 1 \l = 2 pages, 3 presses.
  const cases = [
    ['two branches: the wordier one', 'Branch', [2, 3, 4]],
    ['a loop back to the start is walked once', 'Loop', [2, 2, 2]],
    ['a loop with its exit inside', 'LoopTail', [2, 3, 4]],
    ['one text with both \\p and \\l', 'Falls', [1, 2, 3]],
    ['a called script returns to its caller', 'Caller', [2, 3, 4]],
    ['a called script that ends does not run on', 'MaybeEnds', [3, 3, 3]],
    ['switch/case', 'Switch', [2, 3, 4]],
    ['no text', 'Silent', [0, 0, 0]],
    ['a macro with local labels', 'Macro', [1, 2, 3]],
    ['the end of a file ends the walk', 'Second', [1, 1, 1]],
    ['an unknown text still counts as a box', 'Lost', [1, 1, 1]],
  ];
  let failed = 0;
  const ok = (name, pass, got) => { if (!pass) { failed++; console.error(`FAIL ${name}: got ${JSON.stringify(got)}`); } };
  for (const [name, label, want] of cases) {
    const c = countScene(db, label);
    const got = c && [c.boxes, c.pages, c.presses];
    ok(name, JSON.stringify(got) === JSON.stringify(want), got);
  }
  ok('unresolved labels are named', countScene(db, 'Lost').unresolved.join() === 'NoSuchLabel,T_Missing', countScene(db, 'Lost'));
  ok('unknown root', countScene(db, 'Nowhere') === null, countScene(db, 'Nowhere'));
  ok('"text in" names the owner', countScene(db, 'Branch').where === 'Branch_Long', countScene(db, 'Branch'));
  ok('scene labels, once each', sceneLabels([{ scene: 'M 1,2 VAR_X 0 A' }, { scene: 'M VAR_X 0 A' }, { scene: 'M 1,3 VAR_X 0 B' }]).join() === 'A,B');
  // The real file: the Route 132 scene is one box on one page (C449).
  const r132 = countScene(readRepo(), 'Route132_EventScript_DiveSequence');
  ok('Route 132 is 1 box, 1 page', r132 && r132.boxes === 1 && r132.pages === 1 && !r132.unresolved.length, r132);
  const total = cases.length + 5;
  console.log(`report_scene_boxes selftest: ${total - failed}/${total}`);
  return failed ? 1 : 0;
}

if (require.main === module) {
  const argv = process.argv.slice(2);
  process.exit(argv.includes('--selftest') ? selftest() : report(argv));
}

module.exports = { load, parseMacros, countScene, readRepo, stripComment };
