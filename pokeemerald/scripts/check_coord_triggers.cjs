#!/usr/bin/env node
'use strict';

// Immediate coord-trigger guard (C408).
//
// A map.json coord_event of type "trigger" with `"var": "0"` is TRIGGER_RUN_IMMEDIATELY
// (include/constants/vars.h). TryRunCoordEventScript (src/field_control_avatar.c) hands
// it to RunScriptImmediately (src/script.c), which loops RunScriptCommand on a private
// context until the script ends: no frame passes, no task runs. Any command that waits
// (lock's freeze task, a message box, a movement, a delay) never finishes, so the game
// freezes on the tile. C408 caught two live ones (Route102 / Route116 migration glimpses).
// The fix is always a var gate: `"var": "VAR_TEMP_n", "var_value": "0"` plus
// `setvar VAR_TEMP_n, 1` on every path, which runs the script in the global context.
//
// For every var-0 trigger this resolves the script label (the map's own scripts.inc first,
// then data/scripts/*.inc and data/event_scripts.s), walks it with fall-through into the
// following labels, and follows goto / call / goto_if_* / call_if_* / case targets
// transitively (visited set). Fails (exit 1) when a reachable line is a BLOCKING command
// or a label cannot be resolved, printing `map x,y label -> cmd (file:line)`.
// Exceptions go in ALLOWLIST ("Map x,y" -> reason); empty at C408.
//
// Usage: node scripts/check_coord_triggers.cjs [--selftest]
//        (run by `make check_coord_triggers`, part of `make check_all`)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MAPS_DIR = path.join(ROOT, 'data/maps');
const COMMON = [path.join(ROOT, 'data/event_scripts.s')].concat(
  fs.readdirSync(path.join(ROOT, 'data/scripts')).filter((f) => f.endsWith('.inc')).sort().map((f) => path.join(ROOT, 'data/scripts', f)),
);

const BLOCKING = new Set(['lock', 'lockall', 'msgbox', 'message', 'waitmessage', 'waitbuttonpress', 'applymovement', 'waitmovement', 'delay', 'waitstate', 'waitse', 'waitfanfare', 'fadescreen', 'yesnobox']);
const BLOCKING_PREFIX = ['multichoice', 'trainerbattle', 'warp'];
// Lines after which execution does not fall through to the next line.
const TERMINAL = new Set(['end', 'return', 'goto', 'step_end', 'releaseall_end']);

// "Map x,y" -> reason. Inspect each before adding; every entry must still match a var-0 trigger.
const ALLOWLIST = {};

const isBlocking = (cmd) => BLOCKING.has(cmd) || BLOCKING_PREFIX.some((p) => cmd.startsWith(p));

// text -> { labels: Map(label -> line index), lines: [{cmd, args, raw}] }
function parseScript(text) {
  const labels = new Map();
  const lines = [];
  text.split('\n').forEach((raw, i) => {
    const code = raw.replace(/@.*$/, '').replace(/\/\/.*$/, '').trim();
    const lm = code.match(/^([A-Za-z_][\w]*)::?(.*)$/);
    let rest = code;
    if (lm) {
      labels.set(lm[1], i);
      rest = lm[2].trim();
    }
    const cm = rest.match(/^([.\w]+)\s*(.*)$/);
    lines.push(cm ? { cmd: cm[1], args: cm[2].split(',').map((a) => a.trim()).filter(Boolean), line: i + 1 } : { cmd: '', args: [], line: i + 1 });
  });
  return { labels, lines };
}

// Branch targets of one line (labels only; constants are filtered by the resolver).
function targets(l) {
  if (l.cmd === 'goto' || l.cmd === 'call') return l.args.slice(0, 1);
  if (/^(goto|call)_if/.test(l.cmd) || l.cmd === 'case') return l.args.slice(-1);
  return [];
}

// inputs: { maps: [{name, json, scripts: text}], common: [{file, text}] }
// -> { errors: [string], scanned: number }
function check(inputs, allowlist = ALLOWLIST) {
  const files = [];
  const index = new Map(); // label -> {file index, line index}; map files first, then common
  const addFile = (file, text) => {
    const parsed = parseScript(text);
    files.push({ file, ...parsed });
    return files.length - 1;
  };
  const mapFile = new Map();
  for (const m of inputs.maps) if (m.scripts !== undefined) mapFile.set(m.name, addFile(`data/maps/${m.name}/scripts.inc`, m.scripts));
  const commonIdx = inputs.common.map((c) => addFile(c.file, c.text));
  for (const fi of commonIdx) for (const [label, li] of files[fi].labels) if (!index.has(label)) index.set(label, { fi, li });
  const resolve = (label, mapName) => {
    const own = mapFile.get(mapName);
    if (own !== undefined && files[own].labels.has(label)) return { fi: own, li: files[own].labels.get(label) };
    if (index.has(label)) return index.get(label);
    for (const [name, fi] of mapFile) if (name !== mapName && files[fi].labels.has(label)) return { fi, li: files[fi].labels.get(label) };
    return null;
  };

  const errors = [];
  const usedAllow = new Set();
  let scanned = 0;
  for (const m of inputs.maps) {
    for (const ev of m.json.coord_events || []) {
      if (ev.type !== 'trigger' || String(ev.var) !== '0') continue;
      scanned++;
      const key = `${m.name} ${ev.x},${ev.y}`;
      const start = resolve(ev.script, m.name);
      let hit = null;
      if (!start) hit = `unresolved label ${ev.script}`;
      const visited = new Set();
      const queue = start ? [start] : [];
      while (queue.length && !hit) {
        const { fi, li } = queue.shift();
        const f = files[fi];
        for (let i = li; i < f.lines.length; i++) {
          const k = `${fi}:${i}`;
          if (visited.has(k)) break;
          visited.add(k);
          const l = f.lines[i];
          if (!l.cmd) continue;
          if (isBlocking(l.cmd)) {
            hit = `${l.cmd} (${f.file}:${l.line})`;
            break;
          }
          for (const t of targets(l)) {
            if (!/^[A-Za-z_]\w*$/.test(t)) continue;
            const r = resolve(t, m.name);
            if (r) queue.push(r);
            else {
              hit = `unresolved label ${t} (${f.file}:${l.line})`;
              break;
            }
          }
          if (hit || TERMINAL.has(l.cmd)) break;
        }
      }
      if (!hit) continue;
      if (allowlist[key]) {
        usedAllow.add(key);
        continue;
      }
      errors.push(`${key} ${ev.script} -> ${hit}`);
    }
  }
  for (const key of Object.keys(allowlist)) if (!usedAllow.has(key)) errors.push(`stale ALLOWLIST entry ${key}: no blocking var-0 trigger there`);
  return { errors, scanned };
}

function readInputs() {
  const maps = [];
  for (const name of fs.readdirSync(MAPS_DIR).sort()) {
    const jp = path.join(MAPS_DIR, name, 'map.json');
    if (!fs.existsSync(jp)) continue;
    const sp = path.join(MAPS_DIR, name, 'scripts.inc');
    maps.push({ name, json: JSON.parse(fs.readFileSync(jp, 'utf8')), scripts: fs.existsSync(sp) ? fs.readFileSync(sp, 'utf8') : undefined });
  }
  const common = COMMON.map((f) => ({ file: path.relative(ROOT, f), text: fs.readFileSync(f, 'utf8') }));
  return { maps, common };
}

function selftest() {
  const trig = (x, script, v = '0') => ({ type: 'trigger', x, y: 1, elevation: 3, var: v, var_value: '0', script });
  const scripts = [
    'T_EventScript_Lock::',
    '\tlock',
    '\trelease',
    '\tend',
    '',
    'T_EventScript_ViaGoto::',
    '\tgoto_if_set FLAG_X, T_EventScript_Quiet',
    '\tgoto T_EventScript_Talk',
    '',
    'T_EventScript_Quiet::',
    '\tsetvar VAR_TEMP_1, 1',
    '\tsetflag FLAG_X',
    '\tend',
    '',
    'T_EventScript_Talk::',
    '\tmsgbox T_Text_Hi, MSGBOX_DEFAULT',
    '\tend',
    '',
    'T_EventScript_FallThrough::',
    '\tsetvar VAR_TEMP_1, 1',
    'T_EventScript_FallThrough_Next::',
    '\twaitmovement 0',
    '\tend',
  ].join('\n');
  const map = (coord) => ({ maps: [{ name: 'T', json: { coord_events: coord }, scripts }], common: [] });
  const cases = [
    { name: 'var-0 trigger that locks', inputs: map([trig(1, 'T_EventScript_Lock')]), pass: false, mention: 'T 1,1 T_EventScript_Lock -> lock (data/maps/T/scripts.inc:2)' },
    { name: 'var-0 trigger reaching msgbox through goto', inputs: map([trig(2, 'T_EventScript_ViaGoto')]), pass: false, mention: '-> msgbox' },
    { name: 'var-0 trigger falling through into a label that waits', inputs: map([trig(3, 'T_EventScript_FallThrough')]), pass: false, mention: '-> waitmovement' },
    { name: 'var-0 trigger with an unknown label', inputs: map([trig(4, 'T_EventScript_Missing')]), pass: false, mention: 'unresolved label T_EventScript_Missing' },
    { name: 'var-0 trigger that only sets a var and a flag', inputs: map([trig(5, 'T_EventScript_Quiet')]), pass: true },
    { name: 'var-gated trigger that locks', inputs: map([trig(6, 'T_EventScript_Lock', 'VAR_TEMP_1')]), pass: true },
    { name: 'allowlisted var-0 lock', inputs: map([trig(1, 'T_EventScript_Lock')]), allow: { 'T 1,1': 'selftest' }, pass: true },
    { name: 'stale allowlist entry', inputs: map([trig(5, 'T_EventScript_Quiet')]), allow: { 'T 5,1': 'selftest' }, pass: false, mention: 'stale ALLOWLIST entry T 5,1' },
  ];
  let bad = 0;
  for (const c of cases) {
    const { errors } = check(c.inputs, c.allow || {});
    const ok = c.pass ? errors.length === 0 : errors.length === 1 && errors[0].includes(c.mention);
    if (!ok) {
      bad++;
      console.error(`check_coord_triggers selftest FAILED: ${c.name} (expected ${c.pass ? 'pass' : `fail naming "${c.mention}"`}); errors: ${JSON.stringify(errors)}`);
    }
  }
  if (bad) process.exit(1);
  console.log(`check_coord_triggers selftest OK (${cases.length} cases)`);
}

function main() {
  if (process.argv.includes('--selftest')) {
    selftest();
    return;
  }
  const { errors, scanned } = check(readInputs());
  if (errors.length) {
    console.error(`check_coord_triggers: ${errors.length} var-0 trigger(s) reach a blocking command (RunScriptImmediately would hang; var-gate them with a VAR_TEMP):`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log(`check_coord_triggers: OK (${scanned} var-0 triggers scanned, 0 blocking)`);
}

if (require.main === module) main();

module.exports = { check, parseScript, isBlocking };
