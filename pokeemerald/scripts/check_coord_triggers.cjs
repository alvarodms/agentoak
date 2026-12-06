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
// Second pass (C411), same walker: the map-header scripts that run through
// RunScriptImmediately too (src/script.c MapHeaderRunScriptType: ON_LOAD, ON_TRANSITION,
// ON_RESUME, ON_RETURN_TO_FIELD, ON_DIVE_WARP; TryRunOnWarpIntoMapScript: every
// map_script_2 row of the ON_WARP_INTO_MAP_TABLE). Only ON_FRAME_TABLE runs in the global
// context (ScriptContext_SetupScript) and is skipped. Roots come from each map's
// `<Map>_MapScripts::` table; a reachable BLOCKING command fails as
// `IMMEDIATE <Map> <TYPE> <root> -> <cmd> (file:line)`. Exceptions go in IMMEDIATE_ALLOWLIST
// ("<Map> <TYPE> <root>" -> reason). Fewer than MIN_IMMEDIATE_ROOTS roots = parser failure.
//
// Third pass (C419, #226): ON_FRAME_TABLE rows. TryRunOnFrameMapScript (src/script.c) starts
// the first `map_script_2 VAR, VALUE, SCRIPT` row whose var equals VALUE on every frame the
// field is idle (MapHeaderCheckScriptTable), so a script that ends with VAR still == VALUE
// restarts next frame and the player never gets input back (Route118 BirchSecondWaveCall:
// its goto_if_set early-out ended without a setvar). For each row this runs a path-sensitive
// DFS from SCRIPT carrying `advanced`: set by `setvar VAR, N` (N != VALUE; a setvar back to
// VALUE clears it), addvar / subvar / copyvar / specialvar VAR. Both sides of goto_if_* /
// call_if_* / case are taken; `call` returns to the caller at `return`. A path is fine when it
// reaches end / root-level return / end of file with advanced set, or a warp (warp* commands,
// WARP_SPECIALS), which leaves the map. Otherwise it fails as
// `ONFRAME <Map> <VAR>==<VALUE> <SCRIPT> -> end without advancing <VAR> (file:line) via <label>`.
// Exceptions go in ONFRAME_ALLOWLIST ("<Map> <VAR> <VALUE> <SCRIPT>" -> reason): vanilla rows
// whose var only C code or a special changes. A hack-added row is fixed, never allowlisted.
// Fewer than MIN_ONFRAME_ROWS rows = parser failure.
//
// Usage: node scripts/check_coord_triggers.cjs [--selftest]
//        (run by `make check_coord_triggers`, part of `make check_all`)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MAPS_DIR = path.join(ROOT, 'data/maps');
const MACROS = path.join(ROOT, 'asm/macros/event_macros.inc');
const COMMON = [path.join(ROOT, 'data/event_scripts.s')].concat(
  fs.readdirSync(path.join(ROOT, 'data/scripts')).filter((f) => f.endsWith('.inc')).sort().map((f) => path.join(ROOT, 'data/scripts', f)),
);

const BLOCKING = new Set(['lock', 'lockall', 'msgbox', 'message', 'waitmessage', 'waitbuttonpress', 'applymovement', 'waitmovement', 'delay', 'waitstate', 'waitse', 'waitfanfare', 'fadescreen', 'yesnobox', 'waitdooranim', 'waitfieldeffect', 'fadescreenswapbuffers', 'fadescreenspeed', 'waitmoncry']);
const BLOCKING_PREFIX = ['multichoice', 'trainerbattle', 'warp'];
// Lines after which execution does not fall through to the next line.
const TERMINAL = new Set(['end', 'return', 'goto', 'step_end', 'releaseall_end']);

// "Map x,y" -> reason. Inspect each before adding; every entry must still match a var-0 trigger.
const ALLOWLIST = {};

// map_script types that run through RunScriptImmediately (ON_FRAME_TABLE is not one).
const IMMEDIATE_TYPES = new Set(['ON_LOAD', 'ON_TRANSITION', 'ON_RESUME', 'ON_RETURN_TO_FIELD', 'ON_DIVE_WARP']);
const WARP_INTO_TABLE = 'ON_WARP_INTO_MAP_TABLE';
const MIN_IMMEDIATE_ROOTS = 100;

const MOVE = 'vanilla; ScrCmd_applymovement (src/scrcmd.c) starts the movement and returns FALSE without waiting (waitmovement is what waits), so the immediate loop goes on';
const WARP = 'vanilla; ScrCmd_warpsilent (src/scrcmd.c) returns TRUE after DoDiveWarp, which RunScriptImmediately reads as "run the next command"; the warp itself runs on later frames';
const WAIT = 'ScrCmd_waitstate (src/scrcmd.c) calls ScriptContext_Stop (the GLOBAL context) and returns TRUE, so the immediate loop goes on';
// "<Map> <TYPE> <root>" -> reason. Inspect each hit first; every entry must still be a blocking root.
const IMMEDIATE_ALLOWLIST = {
  'BattleFrontier_BattleArenaBattleRoom ON_WARP_INTO BattleFrontier_BattleArenaBattleRoom_EventScript_SetUpRoomObjects': MOVE,
  'BattleFrontier_BattleDomeBattleRoom ON_WARP_INTO BattleFrontier_BattleDomeBattleRoom_EventScript_SetUpObjects': MOVE,
  'BattleFrontier_BattlePalaceBattleRoom ON_WARP_INTO BattleFrontier_BattlePalaceBattleRoom_EventScript_SetUpRoomObjects': MOVE,
  'BattleFrontier_BattleTowerBattleRoom ON_WARP_INTO BattleFrontier_BattleTowerBattleRoom_EventScript_SetUpObjects': MOVE,
  'VerdanturfTown_BattleTentBattleRoom ON_WARP_INTO VerdanturfTown_BattleTentBattleRoom_EventScript_SetUpObjects': MOVE,
  'TrainerHill_Entrance ON_RESUME TrainerHill_Entrance_OnResume': MOVE,
  'BattleFrontier_BattlePyramidFloor ON_RESUME BattleFrontier_BattlePyramidFloor_OnResume': WARP,
  'BattleFrontier_BattlePyramidTop ON_RESUME BattleFrontier_BattlePyramidTop_OnResume': WARP,
  'ContestHall ON_TRANSITION ContestHall_OnTransition': `vanilla, wireless link contests only (ContestHall_EventScript_TryWaitForLink); ${WAIT}`,
  'PetalburgCity_Gym ON_LOAD PetalburgCity_Gym_OnLoad': `vanilla and unreachable: both ON_LOAD paths setvar VAR_0x8005, 1 before the door calls, and SlideOpenRoomDoors is call_if_eq VAR_0x8005, 0; ${WAIT}`,
};

// ON_FRAME pass (C419). Fewer rows than this means the table parser broke.
const MIN_ONFRAME_ROWS = 280;
// `special X` that leaves the map: a path reaching one is done (the row's map is gone).
const WARP_SPECIALS = new Set([]);
// Commands besides warp* after which the row's map is gone: frontier_reset is
// CallFrontierUtilFunc -> DoSoftReset_ (src/frontier_util.c), the frontier "pause" exit.
const LEAVE_CMDS = new Set(['frontier_reset']);
// Two-valued results: after a path falls through `goto_if_eq V, a`, a following
// `goto_if_eq V, b` (b the other value) always jumps, so its fall-through is dead. Only branch
// lines may sit between them (any other command could rewrite V). goto_if_set/unset F is the
// same with the pair set/unset. Without this the vanilla YES/NO and MALE/FEMALE ladders
// (`goto_if_eq YES ... goto_if_eq NO ... end`) read as reachable ends.
const PAIRS = [['YES', 'NO'], ['TRUE', 'FALSE'], ['MALE', 'FEMALE'], ['set', 'unset']];
const other = (v) => (PAIRS.find((p) => p.includes(v)) || []).find((x) => x !== v);
const STATUS = 'vanilla; frontier_getstatus is CallFrontierUtilFunc -> GetChallengeStatus (src/frontier_util.c), which VarSets VAR_TEMP_CHALLENGE_STATUS to 0xFF first and then to the saved status (never 0)';
const MENU3 = 'vanilla and unreachable: the `end` after the switch follows a multichoice whose 3 options (src/data/script_menu.h) and MULTI_B_PRESSED are all cased';
// "<Map> <VAR> <VALUE> <SCRIPT>" -> reason. Vanilla only, each naming what changes the var.
const ONFRAME_ALLOWLIST = {
  'BattleFrontier_BattleArenaLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleArenaLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattleDomeLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleDomeLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattleFactoryLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleFactoryLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePalaceLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePalaceLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePikeLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePikeLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePikeThreePathRoom VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePikeThreePathRoom_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePyramidLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePyramidLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattleTowerLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleTowerLobby_EventScript_GetChallengeStatus': STATUS,
  'FallarborTown_BattleTentLobby VAR_TEMP_CHALLENGE_STATUS 0 FallarborTown_BattleTentLobby_EventScript_GetChallengeStatus': STATUS,
  'SlateportCity_BattleTentLobby VAR_TEMP_CHALLENGE_STATUS 0 SlateportCity_BattleTentLobby_EventScript_GetChallengeStatus': STATUS,
  'VerdanturfTown_BattleTentLobby VAR_TEMP_CHALLENGE_STATUS 0 VerdanturfTown_BattleTentLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePyramidLobby VAR_TEMP_CHALLENGE_STATUS CHALLENGE_STATUS_WON BattleFrontier_BattlePyramidLobby_EventScript_WonChallenge': `${MENU3} (PickItemsToKeep, MULTI_FRONTIER_ITEM_CHOOSE)`,
  'TrainerHill_Entrance VAR_TEMP_5 1 TrainerHill_Entrance_EventScript_EntryTrigger': `${MENU3} (AskChallengeTrainers, MULTI_YESNOINFO)`,
};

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

// asm/macros/event_macros.inc text -> Map(name -> {blocking: first blocking cmd or null,
// terminal: the body's last command ends the script}). A script line naming one of these
// macros is judged by its body (EventMacro_StaticDenTryRemove ends in `return`, C411).
function parseMacros(text) {
  const macros = new Map();
  let cur = null;
  for (const raw of text.split('\n')) {
    const code = raw.replace(/@.*$/, '').trim();
    const mm = code.match(/^\.macro\s+(\w+)/);
    if (mm) {
      cur = { name: mm[1], blocking: null, last: '' };
      continue;
    }
    if (!cur) continue;
    if (code === '.endm') {
      macros.set(cur.name, { blocking: cur.blocking, terminal: TERMINAL.has(cur.last), last: cur.last });
      cur = null;
      continue;
    }
    const cm = code.match(/^([.\w]+)/);
    if (!cm || cm[1].startsWith('.L')) continue;
    cur.last = cm[1];
    if (!cur.blocking && isBlocking(cm[1])) cur.blocking = cm[1];
  }
  return macros;
}

// Branch targets of one line (labels only; constants are filtered by the resolver).
function targets(l) {
  if (l.cmd === 'goto' || l.cmd === 'call') return l.args.slice(0, 1);
  if (/^(goto|call)_if/.test(l.cmd) || l.cmd === 'case') return l.args.slice(-1);
  return [];
}

// inputs: { maps: [{name, json, scripts: text}], common: [{file, text}] }
// -> { errors: [string], scanned: number }
function check(inputs, allowlist = ALLOWLIST, immediateAllow = IMMEDIATE_ALLOWLIST, onFrameAllow = ONFRAME_ALLOWLIST) {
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

  const macros = parseMacros(inputs.macros || '');
  // First blocking command (or unresolved label) reachable from `label`, or null.
  const walk = (label, mapName) => {
    const start = resolve(label, mapName);
    if (!start) return `unresolved label ${label}`;
    let hit = null;
    const visited = new Set();
    const queue = [start];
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
        const macro = macros.get(l.cmd);
        if (macro && macro.blocking) {
          hit = `${macro.blocking} in macro ${l.cmd} (${f.file}:${l.line})`;
          break;
        }
        if (macro && macro.terminal) break;
        for (const t of targets(l)) {
          if (!/^[A-Za-z_]\w*$/.test(t)) continue;
          const r = resolve(t, mapName);
          if (r) queue.push(r);
          else {
            hit = `unresolved label ${t} (${f.file}:${l.line})`;
            break;
          }
        }
        if (hit || TERMINAL.has(l.cmd)) break;
      }
    }
    return hit;
  };

  const errors = [];
  const usedAllow = new Set();
  let scanned = 0;
  for (const m of inputs.maps) {
    for (const ev of m.json.coord_events || []) {
      if (ev.type !== 'trigger' || String(ev.var) !== '0') continue;
      scanned++;
      const key = `${m.name} ${ev.x},${ev.y}`;
      const hit = walk(ev.script, m.name);
      if (!hit) continue;
      if (allowlist[key]) {
        usedAllow.add(key);
        continue;
      }
      errors.push(`${key} ${ev.script} -> ${hit}`);
    }
  }
  for (const key of Object.keys(allowlist)) if (!usedAllow.has(key)) errors.push(`stale ALLOWLIST entry ${key}: no blocking var-0 trigger there`);

  // Second pass: immediate map-header scripts.
  let roots = 0;
  const usedImm = new Set();
  for (const m of inputs.maps) {
    const own = mapFile.get(m.name);
    if (own === undefined) continue;
    for (const { type, root } of immediateRoots(files[own])) {
      roots++;
      const key = `${m.name} ${type} ${root}`;
      const hit = walk(root, m.name);
      if (!hit) continue;
      if (immediateAllow[key]) {
        usedImm.add(key);
        continue;
      }
      errors.push(`IMMEDIATE ${key} -> ${hit}`);
    }
  }
  for (const key of Object.keys(immediateAllow)) if (!usedImm.has(key)) errors.push(`stale IMMEDIATE_ALLOWLIST entry ${key}: no blocking immediate root there`);

  // Third pass (C419): every ON_FRAME_TABLE row must advance its own var on every path.
  for (const f of files) {
    f.labelAt = new Map();
    for (const [label, li] of f.labels) f.labelAt.set(li, label);
  }
  const NUM = /^(0x[\da-f]+|\d+)$/i;
  // null when every path from row.script advances row.var (or warps away), else the first
  // bad path as "<what> without advancing VAR (file:line) via <label>" or an unresolved label.
  const walkOnFrame = (row, mapName) => {
    const start = resolve(row.script, mapName);
    if (!start) return `unresolved label ${row.script}`;
    const same = (n) => (NUM.test(n) && NUM.test(row.value) ? Number(n) === Number(row.value) : n === row.value);
    const seen = new Set();
    const todo = [{ fi: start.fi, li: start.li, adv: false, stack: [], label: row.script, excl: [], sw: '' }];
    while (todo.length) {
      let { fi, li, adv, stack, label, excl, sw } = todo.pop();
      for (;;) {
        const f = files[fi];
        const stop = (what, line) => (adv ? null : `${what} without advancing ${row.var} (${f.file}:${line}) via ${label}`);
        if (li >= f.lines.length) {
          const bad = stop('end of file', f.lines.length);
          if (bad) return bad;
          break;
        }
        const key = `${fi}:${li}:${adv ? 1 : 0}:${stack.map((r) => `${r.fi}.${r.li}`).join('/')}:${excl.join('/')}:${sw}`;
        if (seen.has(key)) break;
        seen.add(key);
        if (f.labelAt.has(li)) label = f.labelAt.get(li);
        const l = f.lines[li];
        const cmd = l.cmd;
        if (!cmd) {
          li++;
          continue;
        }
        // A macro written in script commands (EventMacro_*) ends where its last command does.
        const macro = macros.get(cmd);
        const macroLast = macro && !macro.last.startsWith('.') ? macro.last : '';
        if (cmd.startsWith('warp') || LEAVE_CMDS.has(cmd) || (cmd === 'special' && WARP_SPECIALS.has(l.args[0]))) break;
        if (['end', 'releaseall_end', 'step_end'].includes(cmd) || macroLast === 'end' || cmd.startsWith('.')) {
          const bad = stop(macroLast === 'end' ? `end in macro ${cmd}` : cmd.startsWith('.') ? `fall-through into data ${cmd}` : 'end', l.line);
          if (bad) return bad;
          break;
        }
        if (cmd === 'return' || macroLast === 'return') {
          if (!stack.length) {
            const bad = stop(cmd === 'return' ? 'return' : `return in macro ${cmd}`, l.line);
            if (bad) return bad;
            break;
          }
          ({ fi, li } = stack[stack.length - 1]);
          stack = stack.slice(0, -1);
          excl = [];
          sw = '';
          continue;
        }
        if (l.args[0] === row.var) {
          if (cmd === 'setvar') adv = !same(l.args[1] || '');
          else if (['addvar', 'subvar', 'copyvar', 'specialvar'].includes(cmd)) adv = true;
        }
        // Two-valued knowledge (PAIRS): `cond` is [var, value, jumpsWhenEqual] for the branch
        // lines it understands; excl holds "var=value" facts meaning var != value on this path.
        const cond =
          cmd === 'goto_if_eq' || cmd === 'goto_if_ne' ? [l.args[0], l.args[1], cmd === 'goto_if_eq']
          : cmd === 'goto_if_set' || cmd === 'goto_if_unset' ? [l.args[0], 'set', cmd === 'goto_if_set']
          : cmd === 'case' && sw ? [sw, l.args[0], true]
          : null;
        if (cmd === 'switch') {
          excl = [];
          sw = l.args[0] || '';
          li++;
          continue;
        }
        if (!cond && cmd !== 'goto') {
          excl = [];
          sw = cmd.startsWith('goto_if') ? sw : '';
        }
        const isCond = /^(goto|call)_if/.test(cmd) || cmd === 'case';
        if (cmd === 'goto' || cmd === 'call' || isCond) {
          const t = isCond ? l.args[l.args.length - 1] || '' : l.args[0] || '';
          const r = /^[A-Za-z_]\w*$/.test(t) ? resolve(t, mapName) : null;
          if (!r) return `unresolved label ${t} (${f.file}:${l.line})`;
          const calls = cmd.startsWith('call');
          // A callee that gotos back to its caller grows the stack without end
          // (BattleTowerMultiBattleRoom AskReadyForOpponents); those lines were already walked
          // at a shallower depth, so the deeper copy is dropped.
          if (calls && stack.length >= 32) break;
          const next = { fi: r.fi, li: r.li, adv, stack: calls ? stack.concat([{ fi, li: li + 1 }]) : stack, label: t, excl: calls ? [] : excl, sw: calls ? '' : sw };
          if (!isCond) {
            ({ fi, li, stack, label, excl, sw } = next);
            continue;
          }
          if (cond) {
            const [v, x, eq] = cond;
            const has = (val) => val !== undefined && excl.includes(`${v}=${val}`);
            // isX: path knows v == x; notX: knows v != x.
            const notX = has(x);
            const isX = has(other(x));
            const jumpDead = eq ? notX : isX;
            const fallDead = eq ? isX : notX;
            const factEq = other(x) !== undefined ? [`${v}=${other(x)}`] : [];
            const factNe = [`${v}=${x}`];
            if (!jumpDead) todo.push({ ...next, excl: excl.concat(eq ? factEq : factNe) });
            if (fallDead) break;
            excl = excl.concat(eq ? factNe : factEq);
          } else todo.push(next);
        }
        li++;
      }
    }
    return null;
  };
  let frameRows = 0;
  const usedFrame = new Set();
  for (const m of inputs.maps) {
    const own = mapFile.get(m.name);
    if (own === undefined) continue;
    for (const row of onFrameRows(files[own], (l) => resolve(l, m.name), files)) {
      frameRows++;
      const key = `${m.name} ${row.var} ${row.value} ${row.script}`;
      const hit = walkOnFrame(row, m.name);
      if (!hit) continue;
      if (onFrameAllow[key]) {
        usedFrame.add(key);
        continue;
      }
      errors.push(`ONFRAME ${m.name} ${row.var}==${row.value} ${row.script} -> ${hit}`);
    }
  }
  for (const key of Object.keys(onFrameAllow)) if (!usedFrame.has(key)) errors.push(`stale ONFRAME_ALLOWLIST entry ${key}: no on-frame row there that ends without advancing its var`);
  return { errors, scanned, roots, allowlisted: usedImm.size, frameRows, frameAllowlisted: usedFrame.size };
}

// Parsed scripts.inc -> [{var, value, script}]: every map_script_2 row of the table that its
// *_MapScripts:: points MAP_SCRIPT_ON_FRAME_TABLE at (rows until `.2byte 0`).
function onFrameRows(f, resolve, files) {
  const out = [];
  const table = [...f.labels.keys()].find((l) => l.endsWith('_MapScripts'));
  if (!table) return out;
  for (let i = f.labels.get(table); i < f.lines.length; i++) {
    const l = f.lines[i];
    if (l.cmd === '.byte' || l.cmd === 'end') break;
    if (l.cmd !== 'map_script' || l.args[0] !== 'MAP_SCRIPT_ON_FRAME_TABLE') continue;
    const at = resolve(l.args[1]);
    if (!at) continue;
    const tf = files[at.fi];
    for (let j = at.li; j < tf.lines.length; j++) {
      const r = tf.lines[j];
      if (r.cmd === '.2byte') break;
      if (r.cmd === 'map_script_2' && r.args.length >= 3) out.push({ var: r.args[0], value: r.args[1], script: r.args[2] });
    }
  }
  return out;
}

// Parsed scripts.inc -> [{type, root}] from its *_MapScripts:: table (map_script rows until
// `.byte 0`); an ON_WARP_INTO_MAP_TABLE row contributes every map_script_2 label of its table.
function immediateRoots(f) {
  const out = [];
  const table = [...f.labels.keys()].find((l) => l.endsWith('_MapScripts'));
  if (!table) return out;
  for (let i = f.labels.get(table); i < f.lines.length; i++) {
    const l = f.lines[i];
    if (l.cmd === '.byte' || l.cmd === 'end') break;
    if (l.cmd !== 'map_script' || l.args.length < 2) continue;
    const type = l.args[0].replace(/^MAP_SCRIPT_/, '');
    if (IMMEDIATE_TYPES.has(type)) out.push({ type, root: l.args[1] });
    else if (type === WARP_INTO_TABLE && f.labels.has(l.args[1])) {
      for (let j = f.labels.get(l.args[1]); j < f.lines.length; j++) {
        const r = f.lines[j];
        if (r.cmd === '.2byte') break;
        if (r.cmd === 'map_script_2' && r.args.length >= 3) out.push({ type: 'ON_WARP_INTO', root: r.args[2] });
      }
    }
  }
  return out;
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
  return { maps, common, macros: fs.readFileSync(MACROS, 'utf8') };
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
  // Map I: one map_script row of `type` pointing at `root`, plus every label the cases use.
  const immScripts = (type, root) => [
    'I_MapScripts::',
    `\tmap_script MAP_SCRIPT_${type}, ${root}`,
    '\t.byte 0',
    '',
    'I_OnTransition:',
    '\tsetvar VAR_TEMP_1, 0',
    '\tcall I_EventScript_Talk',
    '\tend',
    '',
    'I_EventScript_Talk::',
    '\tmsgbox I_Text_Hi, MSGBOX_DEFAULT',
    '\treturn',
    '',
    'I_OnQuiet:',
    '\tsetmetatile 1, 1, METATILE_X, TRUE',
    '\tend',
    '',
    'I_OnFrame:',
    '\tmap_script_2 VAR_TEMP_1, 0, I_EventScript_FrameTalk',
    '\t.2byte 0',
    '',
    'I_EventScript_FrameTalk::',
    '\tsetvar VAR_TEMP_1, 1',
    '\tmsgbox I_Text_Hi, MSGBOX_DEFAULT',
    '\tend',
    '',
    'I_OnWarp:',
    '\tmap_script_2 VAR_TEMP_1, 0, I_EventScript_WarpDelay',
    '\t.2byte 0',
    '',
    'I_EventScript_WarpDelay::',
    '\tdelay 1',
    '\tend',
    '',
    'I_OnResumeMacro:',
    '\tcall I_EventScript_TryRemove',
    '\tend',
    '',
    'I_EventScript_TryRemove::',
    '\tM_Remove',
    '',
    'I_EventScript_Later::',
    '\tlock',
    '\tend',
    '',
    'I_OnResumeTalk:',
    '\tM_Talk',
    '\tend',
  ].join('\n');
  const macros = ['\t.macro M_Remove', '\tremoveobject VAR_LAST_TALKED', '\treturn', '\t.endm', '\t.macro M_Talk', '\tlock', '\trelease', '\t.endm'].join('\n');
  const imm = (type, root = 'I_OnTransition') => ({ maps: [{ name: 'I', json: {}, scripts: immScripts(type, root) }], common: [], macros });
  // Map F (C419): one ON_FRAME row `VAR_F == 1 -> root`; every case's script is in the file.
  const frameScripts = (root) => [
    'F_MapScripts::',
    '\tmap_script MAP_SCRIPT_ON_FRAME_TABLE, F_OnFrame',
    '\t.byte 0',
    '',
    'F_OnFrame:',
    `\tmap_script_2 VAR_F, 1, ${root}`,
    '\t.2byte 0',
    '',
    'F_EventScript_FlagOnly::',
    '\tsetflag FLAG_X',
    '\tend',
    '',
    'F_EventScript_EarlyOut::',
    '\tgoto_if_set FLAG_X, F_EventScript_EarlyOutEnd',
    '\tlockall',
    '\tmsgbox F_Text_Call, MSGBOX_DEFAULT',
    '\tsetflag FLAG_X',
    '\tsetvar VAR_F, 2',
    '\treleaseall',
    'F_EventScript_EarlyOutEnd::',
    '\tend',
    '',
    'F_EventScript_BothPaths::',
    '\tgoto_if_set FLAG_X, F_EventScript_BothPathsEnd',
    '\tsetflag FLAG_X',
    '\tsetvar VAR_F, 2',
    '\tend',
    'F_EventScript_BothPathsEnd::',
    '\tsetvar VAR_F, 2',
    '\tend',
    '',
    'F_EventScript_ViaCall::',
    '\tcall F_EventScript_Advance',
    '\tend',
    '',
    'F_EventScript_Advance::',
    '\tsetvar VAR_F, 2',
    '\treturn',
    '',
    'F_EventScript_SetBack::',
    '\tsetvar VAR_F, 2',
    '\tsetvar VAR_F, 1',
    '\tend',
    '',
    'F_EventScript_YesNo::',
    '\tmsgbox F_Text_Call, MSGBOX_YESNO',
    '\tgoto_if_eq VAR_RESULT, YES, F_EventScript_BothPathsEnd',
    '\tgoto_if_eq VAR_RESULT, NO, F_EventScript_BothPathsEnd',
    '\tend',
    '',
    'F_EventScript_YesOnly::',
    '\tmsgbox F_Text_Call, MSGBOX_YESNO',
    '\tgoto_if_eq VAR_RESULT, YES, F_EventScript_BothPathsEnd',
    '\tend',
    '',
    'F_EventScript_Warp::',
    '\twarp MAP_X, 1, 1',
    '\twaitstate',
    '\tend',
  ].join('\n');
  const frame = (root) => ({ maps: [{ name: 'F', json: {}, scripts: frameScripts(root) }], common: [], macros: '' });
  const cases = [
    { name: 'var-0 trigger that locks', inputs: map([trig(1, 'T_EventScript_Lock')]), pass: false, mention: 'T 1,1 T_EventScript_Lock -> lock (data/maps/T/scripts.inc:2)' },
    { name: 'var-0 trigger reaching msgbox through goto', inputs: map([trig(2, 'T_EventScript_ViaGoto')]), pass: false, mention: '-> msgbox' },
    { name: 'var-0 trigger falling through into a label that waits', inputs: map([trig(3, 'T_EventScript_FallThrough')]), pass: false, mention: '-> waitmovement' },
    { name: 'var-0 trigger with an unknown label', inputs: map([trig(4, 'T_EventScript_Missing')]), pass: false, mention: 'unresolved label T_EventScript_Missing' },
    { name: 'var-0 trigger that only sets a var and a flag', inputs: map([trig(5, 'T_EventScript_Quiet')]), pass: true },
    { name: 'var-gated trigger that locks', inputs: map([trig(6, 'T_EventScript_Lock', 'VAR_TEMP_1')]), pass: true },
    { name: 'allowlisted var-0 lock', inputs: map([trig(1, 'T_EventScript_Lock')]), allow: { 'T 1,1': 'selftest' }, pass: true },
    { name: 'stale allowlist entry', inputs: map([trig(5, 'T_EventScript_Quiet')]), allow: { 'T 5,1': 'selftest' }, pass: false, mention: 'stale ALLOWLIST entry T 5,1' },
    // Second pass (C411): map-header scripts run by RunScriptImmediately.
    { name: 'ON_TRANSITION calling a label that does msgbox', inputs: imm('ON_TRANSITION'), pass: false, mention: 'IMMEDIATE I ON_TRANSITION I_OnTransition -> msgbox (data/maps/I/scripts.inc:' },
    { name: 'ON_LOAD that only sets metatiles', inputs: imm('ON_LOAD', 'I_OnQuiet'), pass: true },
    { name: 'ON_FRAME_TABLE row that waits (global context, skipped)', inputs: imm('ON_FRAME_TABLE', 'I_OnFrame'), pass: true },
    { name: 'ON_WARP_INTO_MAP_TABLE row that delays', inputs: imm('ON_WARP_INTO_MAP_TABLE', 'I_OnWarp'), pass: false, mention: 'IMMEDIATE I ON_WARP_INTO I_EventScript_WarpDelay -> delay' },
    { name: 'macro ending in return stops the fall-through', inputs: imm('ON_RESUME', 'I_OnResumeMacro'), pass: true },
    { name: 'macro whose body waits', inputs: imm('ON_RESUME', 'I_OnResumeTalk'), pass: false, mention: 'lock in macro M_Talk' },
    { name: 'allowlisted immediate root', inputs: imm('ON_TRANSITION'), immAllow: { 'I ON_TRANSITION I_OnTransition': 'selftest' }, pass: true },
    { name: 'stale immediate allowlist entry', inputs: imm('ON_LOAD', 'I_OnQuiet'), immAllow: { 'I ON_LOAD I_OnQuiet': 'selftest' }, pass: false, mention: 'stale IMMEDIATE_ALLOWLIST entry I ON_LOAD I_OnQuiet' },
    // Third pass (C419): ON_FRAME rows must advance their own var on every path.
    { name: 'ON_FRAME row that only sets a flag', inputs: frame('F_EventScript_FlagOnly'), pass: false, mention: 'ONFRAME F VAR_F==1 F_EventScript_FlagOnly -> end without advancing VAR_F (data/maps/F/scripts.inc:11) via F_EventScript_FlagOnly' },
    { name: 'ON_FRAME goto_if_set early-out to a bare end (#226)', inputs: frame('F_EventScript_EarlyOut'), pass: false, mention: '-> end without advancing VAR_F (data/maps/F/scripts.inc:21) via F_EventScript_EarlyOutEnd' },
    { name: 'ON_FRAME setvar on both paths', inputs: frame('F_EventScript_BothPaths'), pass: true },
    { name: 'ON_FRAME setvar inside a called subroutine', inputs: frame('F_EventScript_ViaCall'), pass: true },
    { name: 'ON_FRAME setvar back to the row value', inputs: frame('F_EventScript_SetBack'), pass: false, mention: 'ONFRAME F VAR_F==1 F_EventScript_SetBack -> end without advancing VAR_F' },
    { name: 'ON_FRAME YES/NO ladder: the end after it is unreachable', inputs: frame('F_EventScript_YesNo'), pass: true },
    { name: 'ON_FRAME YES-only branch: the NO path ends', inputs: frame('F_EventScript_YesOnly'), pass: false, mention: 'ONFRAME F VAR_F==1 F_EventScript_YesOnly -> end without advancing VAR_F' },
    { name: 'ON_FRAME warp leaves the map', inputs: frame('F_EventScript_Warp'), pass: true },
    { name: 'allowlisted ON_FRAME row', inputs: frame('F_EventScript_FlagOnly'), frameAllow: { 'F VAR_F 1 F_EventScript_FlagOnly': 'selftest' }, pass: true },
    { name: 'stale ON_FRAME allowlist entry', inputs: frame('F_EventScript_BothPaths'), frameAllow: { 'F VAR_F 1 F_EventScript_BothPaths': 'selftest' }, pass: false, mention: 'stale ONFRAME_ALLOWLIST entry F VAR_F 1 F_EventScript_BothPaths' },
  ];
  let bad = 0;
  for (const c of cases) {
    const { errors } = check(c.inputs, c.allow || {}, c.immAllow || {}, c.frameAllow || {});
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
  const { errors, scanned, roots, allowlisted, frameRows, frameAllowlisted } = check(readInputs());
  if (roots < MIN_IMMEDIATE_ROOTS) errors.push(`only ${roots} immediate map-script roots found (< ${MIN_IMMEDIATE_ROOTS}): the *_MapScripts:: parser is broken`);
  if (frameRows < MIN_ONFRAME_ROWS) errors.push(`only ${frameRows} on-frame rows found (< ${MIN_ONFRAME_ROWS}): the ON_FRAME_TABLE parser is broken`);
  if (errors.length) {
    console.error(`check_coord_triggers: ${errors.length} error(s): var-0 triggers or immediate map scripts (ON_LOAD/ON_TRANSITION/ON_RESUME/ON_RETURN_TO_FIELD/ON_DIVE_WARP/ON_WARP_INTO) reach a blocking command; RunScriptImmediately passes no frame. Var-gate a trigger with a VAR_TEMP; move map-script waits to an ON_FRAME_TABLE row. ONFRAME rows (TryRunOnFrameMapScript) restart every frame until their var changes: setvar it on every path, early-outs included:`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log(`check_coord_triggers: OK (${scanned} var-0 triggers scanned, ${roots} immediate map-script roots scanned (${allowlisted} allowlisted), ${frameRows} on-frame rows scanned (${frameAllowlisted} allowlisted), 0 blocking)`);
}

if (require.main === module) main();

module.exports = { check, parseScript, isBlocking };
