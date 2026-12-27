#!/usr/bin/env node
'use strict';

// Gift result lint (C456): no item is ever lost to a full Bag.
//
// When the Bag has no room, `giveitem` prints NOTHING and only sets VAR_RESULT to FALSE. A script that
// sets its "gift received" flag anyway loses the item for good, without a word to the player.
// (scripts/check_gifts.cjs is something else: it checks which species form a gift is.)
//
//   Rule 1  the command right after a `giveitem` must test VAR_RESULT.
//   Rule 2  one path (a label block, plus fall-through into the next label) must not hold two
//           `giveitem`s without a saved flag or var between them: when the second one is refused, the first is
//           given again on every talk. Test for room for both before the speech instead.
//
// Exempt from rule 1: HMs and POCKET_KEY_ITEMS (src/data/items.h). The player gets one of each and
// those pockets have room for all of them. How many were exempted is printed.
//
// The pattern to copy (C456):
//     checkitemspace ITEM_X, n
//     goto_if_eq VAR_RESULT, FALSE, <a "make some room" script>
//     msgbox <the speech>
//     giveitem ITEM_X, n
//     goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
//     setflag <received>
//
// Exceptions: scripts/check_gift_results_allowlist.json, rows { label, item, rule, why }. `why` says
// how the item is kept, or starts with "Known loss" when it isn't. A row without a why fails, and so
// does a stale one (nothing left to excuse).
//
// Usage: node scripts/check_gift_results.cjs [--selftest | --report]   (make check_gift_results)
//        --report lists every hit, allowlisted or not, and never fails.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ALLOWLIST = path.join(__dirname, 'check_gift_results_allowlist.json');
const ITEMS_H = path.join(ROOT, 'src/data/items.h');
const MIN_GIFTS = 150; // floor: catches a broken scan, not gifts being removed

const TESTS_RESULT = /^(?:(?:goto|call)_if_(?:eq|ne|lt|le|gt|ge)|compare|switch)\s+VAR_RESULT\b/;
const ENDS_PATH = /^(?:end|return|goto)\b/;
// a saved flag or var; the 0x8000 and TEMP ones are scratch space
const RECORDS_GIFT = /^set(?:flag\s+FLAG_(?!TEMP_)|var\s+VAR_(?!0x|TEMP_|RESULT))/;

// ITEM_X -> true when it is an HM or lives in the KEY ITEMS pocket
function keyItems(source) {
  const keys = new Set();
  let item = null;
  for (const line of source.split('\n')) {
    const head = line.match(/^\s*\[(ITEM_\w+)\]\s*=/);
    if (head) item = head[1];
    if (item && /\.pocket\s*=\s*POCKET_KEY_ITEMS\b/.test(line)) keys.add(item);
  }
  return keys;
}
const isExempt = (item, keys) => keys.has(item) || /^ITEM_HM(\d|_)/.test(item);

// Script text -> [{ lineNo, label, cmd }]; label lines have cmd null
function commands(source) {
  const out = [];
  let label = '?';
  source.split('\n').forEach((raw, i) => {
    const line = raw.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(/(?:@|\/\/).*$/, '').trim();
    if (!line) return;
    const head = line.match(/^(\w+)::?$/);
    if (head) label = head[1];
    out.push({ lineNo: i + 1, label, cmd: head ? null : line });
  });
  return out;
}

// One script file -> { gifts, exempt, hits: [{ rule, label, item, lineNo, why }] }
function checkSource(source, keys) {
  const cmds = commands(source);
  const hits = [];
  let gifts = 0;
  let exempt = 0;
  let pending = null; // the gift on this path that no flag has recorded yet
  cmds.forEach(({ lineNo, label, cmd }, i) => {
    if (cmd === null) return; // a label: the path falls through into it
    const gift = cmd.match(/^giveitem\s+(\w+)/);
    if (!gift) {
      if (ENDS_PATH.test(cmd) || RECORDS_GIFT.test(cmd)) pending = null;
      return;
    }
    const item = gift[1];
    gifts++;
    const next = cmds.slice(i + 1).find((c) => c.cmd !== null);
    if (isExempt(item, keys)) exempt++;
    else if (!next || !TESTS_RESULT.test(next.cmd)) {
      hits.push({ rule: 1, label, item, lineNo, why: `the next command is "${next ? next.cmd : '(none)'}", not a test of VAR_RESULT` });
    }
    if (pending) hits.push({ rule: 2, label, item, lineNo, why: `${pending.item} (line ${pending.lineNo}) is given on the same path and nothing records it first` });
    pending = { item, lineNo };
  });
  return { gifts, exempt, hits };
}

const rowKey = (r) => `${r.label} ${r.item} rule ${r.rule}`;

// Hits minus the allowlisted ones, and what is wrong with the allowlist itself
function applyAllowlist(hits, rows) {
  const failures = [];
  const excused = new Set();
  for (const row of rows) {
    const key = rowKey(row);
    if (typeof row.why !== 'string' || !row.why.trim()) failures.push(`allowlist: ${key} has no "why"`);
    if (excused.has(key)) failures.push(`allowlist: ${key} is listed twice`);
    excused.add(key);
    if (!hits.some((h) => rowKey(h) === key)) failures.push(`allowlist: ${key} is stale (nothing to excuse); remove it`);
  }
  return { open: hits.filter((h) => !excused.has(rowKey(h))), failures };
}

function incFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? incFiles(p) : e.name.endsWith('.inc') ? [p] : [];
  }).sort();
}

function scan() {
  const keys = keyItems(fs.readFileSync(ITEMS_H, 'utf8'));
  const total = { gifts: 0, exempt: 0, hits: [] };
  for (const file of incFiles(path.join(ROOT, 'data'))) {
    const r = checkSource(fs.readFileSync(file, 'utf8'), keys);
    total.gifts += r.gifts;
    total.exempt += r.exempt;
    total.hits.push(...r.hits.map((h) => ({ ...h, file: path.relative(ROOT, file) })));
  }
  return total;
}

const show = (h) => `${h.file}:${h.lineNo} ${h.label}: ${h.item}, rule ${h.rule}: ${h.why}`;

function main(report) {
  const { gifts, exempt, hits } = scan();
  if (report) {
    hits.forEach((h) => console.log(show(h)));
    console.log(`check_gift_results --report: ${hits.length} hit(s) in ${gifts} gifts`);
    return 0;
  }
  if (gifts < MIN_GIFTS) {
    console.log(`check_gift_results: FAIL: only ${gifts} giveitem commands found (< ${MIN_GIFTS}): parser broke?`);
    return 1;
  }
  const rows = JSON.parse(fs.readFileSync(ALLOWLIST, 'utf8'));
  const { open, failures } = applyAllowlist(hits, rows);
  open.forEach((h) => console.log(`FAIL ${show(h)}`));
  failures.forEach((f) => console.log(`FAIL ${f}`));
  const losses = rows.filter((r) => /^known loss/i.test(r.why || '')).length;
  if (open.length || failures.length) {
    console.log(`check_gift_results: ${open.length} unsafe gift(s), ${failures.length} allowlist problem(s). ` +
      'The pattern to copy is at the top of scripts/check_gift_results.cjs.');
    return 1;
  }
  console.log(`check_gift_results: OK, ${gifts} gifts, ${exempt} key items/HMs exempt, ${rows.length} allowlisted (${losses} known loss)`);
  return 0;
}

function selftest() {
  const keys = keyItems('[ITEM_POTION] =\n{\n.pocket = POCKET_ITEMS,\n},\n[ITEM_SCANNER] =\n{\n.pocket = POCKET_KEY_ITEMS,\n},\n');
  const FULL = ' goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull\n';
  const cases = [ // [name, script, rules hit]
    ['the ex-Magma grunt before C455: flag set whatever happened',
      'E::\n lock\n msgbox T, MSGBOX_DEFAULT\n giveitem ITEM_POTION\n setflag FLAG_X\n release\n end\n', '1'],
    ['two checked gifts before one flag',
      `E::\n giveitem ITEM_POTION, 3\n${FULL} giveitem ITEM_TM02\n${FULL} setflag FLAG_X\n end\n`, '2'],
    ['two gifts split by a fall-through label',
      `E::\n giveitem ITEM_POTION\n${FULL}F::\n giveitem ITEM_TM02\n${FULL} setflag FLAG_X\n end\n`, '2'],
    ['two gifts, each with its own flag',
      `E::\n giveitem ITEM_POTION\n${FULL} setflag FLAG_X\n giveitem ITEM_TM02\n${FULL} setflag FLAG_Y\n end\n`, ''],
    ['two gifts in two scripts',
      `E::\n giveitem ITEM_POTION\n${FULL} end\nF::\n giveitem ITEM_TM02\n${FULL} end\n`, ''],
    ['a correct gift',
      `E::\n checkitemspace ITEM_POTION\n goto_if_eq VAR_RESULT, FALSE, N\n giveitem ITEM_POTION\n${FULL} setflag FLAG_X\n end\n`, ''],
    ['compare VAR_RESULT counts as a test', 'E::\n giveitem ITEM_POTION\n compare VAR_RESULT, FALSE\n goto_if_eq N\n end\n', ''],
    ['a test of another variable does not', 'E::\n giveitem ITEM_POTION\n goto_if_eq VAR_0x8004, FALSE, N\n end\n', '1'],
    ['a commented-out test does not', 'E::\n giveitem ITEM_POTION\n @ goto_if_eq VAR_RESULT, FALSE, N\n setflag FLAG_X\n end\n', '1'],
    ['a key item', 'E::\n giveitem ITEM_SCANNER\n setflag FLAG_X\n end\n', ''],
    ['an HM', 'E::\n giveitem ITEM_HM_SURF\n setflag FLAG_X\n end\n', ''],
  ];
  let bad = 0;
  const expect = (name, got, want) => {
    if (got === want) return;
    bad++;
    console.log(`check_gift_results: selftest FAILED: ${name}: got [${got}], expected [${want}]`);
  };
  for (const [name, source, want] of cases) expect(name, checkSource(source, keys).hits.map((h) => h.rule).join(), want);
  const hit = { label: 'E', item: 'ITEM_POTION', rule: 1 };
  const verdict = (hits, rows) => { const r = applyAllowlist(hits, rows); return `${r.open.length} open, ${r.failures.length} bad`; };
  expect('allowlisted with a reason', verdict([hit], [{ ...hit, why: 'x' }]), '0 open, 0 bad');
  expect('allowlisted without a why', verdict([hit], [{ ...hit }]), '0 open, 1 bad');
  expect('stale allowlist row', verdict([], [{ ...hit, why: 'x' }]), '0 open, 1 bad');
  expect('a row for rule 1 does not excuse rule 2', verdict([{ ...hit, rule: 2 }], [{ ...hit, why: 'x' }]), '1 open, 1 bad');
  console.log(`check_gift_results: selftest ${bad ? 'FAILED' : 'OK'} (${cases.length + 4} cases)`);
  return bad ? 1 : 0;
}

if (process.argv.includes('--selftest')) process.exit(selftest());
process.exit(main(process.argv.includes('--report')));
