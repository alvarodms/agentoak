#!/usr/bin/env node
'use strict';

// Beat scaffolder (C405, tech-debt 368-404).
//
// One beat config (scripts/beat_configs/<id>.json) produces everything a
// shipped discovery beat needs except the scene itself:
//   map.json          the beat's object_events, appended as text (2-space format,
//                     elevation read from map.bin, never from the config);
//   scripts.inc       `call <Setup>` in OnTransition (just before its `end`, or
//                     as its first line under rule R-EXIT below), the Setup/Hide
//                     gate block (after an `@ new_beat:<id>` marker), and TODO
//                     stubs for talk scripts and texts that are absent;
//   beats.json        the derived row, appended as the last element;
//   <out>/playtests/  three failing TODO playtest skeletons (after, ungated, ended),
//                     never written into the live playtests/.
// Every block is ADDED, or SKIP when identical content is already there. The
// same label, local_id or row id with DIFFERENT content refuses ("conflict, not
// stacking"), so a second run changes nothing. Every file edit is a pure
// text -> text transform; only main() and the selftest touch the disk.
//
// R-EXIT (C406): an OnTransition that can stop before its final `end` would skip
// a call placed there. exitHazard() reports a path when the body holds (a) any
// goto / goto_if_* (the Route 128 shape), or (b) a call / call_if_* whose target
// can reach `end` (following the target's goto/goto_if/call/fall-through edges
// from check_beats walkLabels, depth <= 8; Sootopolis: call_if_eq
// SetExitCaveOfOriginObjPos -> end in state 4). Then the call goes on the
// label's first line. An existing call anywhere in the body is a SKIP, unless it
// sits below the hazard line (conflict).
//
// Config (all keys required unless marked optional):
//   id            beats.json row id
//   arc           copied verbatim into the row
//   register      place|fight|trace (scripts/lib/beats.cjs REGISTERS; weather is
//                 banned from v3.4 by check_beats RM)
//   shape         object | talk | sound   (sound = playse + delay stub, no text)
//   map           folder under data/maps; the MAP_ id is read from its map.json "id"
//   stem          labels <map>_EventScript_<stem>BeatSetup / <stem>BeatHide
//   hypothesis    non-empty design hypothesis
//   seeFirst      what is on screen before box 1; check_beats SFV (no says|tells|
//                 explains|reads) runs on it through check_beats.crossCheck
//   missPath      what an ungated player sees
//   d1Check       one sentence: why nothing points at page 3 / GLIGAR_HOENN
//                 (the map must also not be D1-excluded, check_beats B3)
//   namesCause    must be literally false
//   requires      >= 1 of {"flag": FLAG_X} | {"trainer": TRAINER_X}; all must hold
//   endsWhen      [{"flag": FLAG_Y}]; any one set hides the beat (optional, may be [])
//   objects       [{localId, gfx, x, y, movement, script (optional), hideFlag}];
//                 no `elevation` key; hideFlag must be FLAG_TEMP_*; the tile must
//                 pass check_object_tiles tileProblems (collision 0, no warp/water/
//                 ledge behaviour) and hold no other object, warp or scripted
//                 destination; script must be in scripts.inc or talkScripts
//   layouts       optional [LAYOUT_*]: other layouts the map switches to at runtime
//                 (setmaplayoutindex, e.g. LAYOUT_SOOTOPOLIS_CITY_LEGENDS_BATTLE).
//                 Every object tile must pass tileProblems in each of them too, at
//                 the same elevation as in the map's own layout (refused otherwise,
//                 and for an unknown id); map.json elevation still comes from the
//                 map's own layout
//   talkScripts   labels; a stub is emitted only when the label is absent
//   sound         {"se": "SE_X", "delay": n}, shape sound only
//   texts         optional {"<Label>": "line1\nline2"}: the .string payload without
//                 the final $ (a JSON newline is \n; write \\p / \\l for the others).
//                 Linted (<= 30 chars and <= check_text_width MAX_WIDTH px per line,
//                 no {PLAYER}/player/birch/notebook/ink); a present label must hold
//                 exactly this payload, an absent one gets a TODO stub
//   spawn         {"x", "y", "facing"} playtest skeleton start
//   playtestPrefix  skeleton names <prefix>-after / -ungated / -ended
//   skeletonFlags, skeletonVars, skeletonParty, skeletonDefeatedTrainers
//                 optional base scenario for the skeletons
//   beatsRow      the row fields not derivable above: object, trainer, gate, tiles,
//                 labels, playtests, speaker (only these)
//   _cite         optional, free text, ignored
// Derived row fields (never copied from beatsRow): id, arc, register, map,
// hideFlag (first object's), seeFirst. Key order matches the live rows: id, arc,
// register, map, object, trainer, gate, hideFlag, tiles, labels, playtests,
// speaker, seeFirst; absent keys are left out.
//
// Skeleton scenarios are derived by parsing the GENERATED Setup block's goto_if
// lines, not the config (anti-circular): after = every goto_if_unset flag set and
// goto_if_not_defeated trainer beaten; ungated = after minus the first gate line;
// ended = after plus the first goto_if_set flag. `after` takes a screenshot
// before any talk. Every skeleton's checks start "TODO(new_beat): ", so a copy
// left in playtests/ fails --lint-todos, as does a stub left in a scripts.inc.
//
// Usage: node scripts/new_beat.cjs <config> --out <dir>    copy map.json, scripts.inc,
//          beats.json into <dir> (mirroring their paths) unless already there,
//          apply there, write skeletons to <dir>/playtests/
//        node scripts/new_beat.cjs <config> --dry-run      print a diff, write nothing
//        node scripts/new_beat.cjs <config> --live --out <dir>   apply to the live
//          tree; skeletons still go to <dir>/playtests/ (not pokeemerald/playtests)
//        node scripts/new_beat.cjs <config> --parity       strip the beat from a temp
//          copy of the live files, regenerate, compare (see parity())
//        node scripts/new_beat.cjs --lint-todos | --selftest
//        (all three run by `make check_new_beat`, part of `make check_all`)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const tiles = require('./check_object_tiles.cjs');
const { REGISTERS, validateRows } = require('./lib/beats.cjs');
const { crossCheck, walkLabels } = require('./check_beats.cjs');
const { measure, lostLines, MAX_WIDTH } = require('./check_text_width.cjs');

const ROOT = path.join(__dirname, '..');
const BEATS_REL = 'scripts/beats.json';
const CONFIGS_DIR = path.join(__dirname, 'beat_configs');
const CHECKPOINTS_TS = path.join(ROOT, '../src/emulator/checkpoints.ts');
const mapJsonRel = (map) => `data/maps/${map}/map.json`;
const scriptsRel = (map) => `data/maps/${map}/scripts.inc`;
const touchedFiles = (cfg) => [mapJsonRel(cfg.map), scriptsRel(cfg.map), BEATS_REL];

const TODO = 'TODO(new_beat)';
const MAX_CHARS = 30;
const SHAPES = ['object', 'talk', 'sound'];
const FACINGS = ['up', 'down', 'left', 'right'];
const CRAFT_FIELDS = ['hypothesis', 'seeFirst', 'missPath', 'd1Check'];
const REQUIRED_FIELDS = ['id', 'arc', 'register', 'shape', 'map', 'stem', ...CRAFT_FIELDS];
const ROW_ORDER = ['id', 'arc', 'register', 'map', 'object', 'trainer', 'gate', 'hideFlag', 'tiles', 'labels', 'playtests', 'speaker', 'seeFirst'];
const ROW_DERIVED = ['id', 'arc', 'register', 'map', 'hideFlag', 'seeFirst'];
const ROW_FROM_CONFIG = ROW_ORDER.filter((k) => !ROW_DERIVED.includes(k));
const OBJECT_KEYS = ['localId', 'gfx', 'x', 'y', 'movement', 'script', 'hideFlag'];
const CONFIG_KEYS = [...REQUIRED_FIELDS, 'namesCause', 'requires', 'endsWhen', 'objects', 'layouts', 'talkScripts', 'sound', 'texts',
  'spawn', 'playtestPrefix', 'skeletonFlags', 'skeletonVars', 'skeletonParty', 'skeletonDefeatedTrainers', 'beatsRow', '_cite'];
// v3.6 forbidden-names rule for new beat text.
const FORBIDDEN_TEXT = /\{PLAYER\}|\b(player|birch|notebook|ink)\b/i;
// Same maps as check_beats B3 (D1: nothing near Dewford/Route 106/Granite Cave/Lilycove).
const D1_MAP = /^(GraniteCave_|Route106$|LilycoveCity|DewfordTown)/;

class Refusal extends Error {
  constructor(reasons) {
    super(reasons.join('\n'));
    this.reasons = reasons;
  }
}

// ---- constants tables (live include/, read once) --------------------------------

let envCache = null;
function env() {
  if (envCache) return envCache;
  const defines = (rel, re) => {
    const out = new Set();
    for (const m of fs.readFileSync(path.join(ROOT, rel), 'utf8').matchAll(re)) out.add(m[1]);
    return out;
  };
  envCache = {
    flags: defines('include/constants/flags.h', /^#define\s+(FLAG_\w+)/gm),
    trainers: defines('include/constants/opponents.h', /^#define\s+(TRAINER_\w+)/gm),
    gfx: defines('include/constants/event_objects.h', /^#define\s+(OBJ_EVENT_GFX_\w+)/gm),
    movements: defines('include/constants/event_object_movement.h', /^#define\s+(MOVEMENT_TYPE_\w+)/gm),
    songs: defines('include/constants/songs.h', /^#define\s+((?:SE|MUS)_\w+)/gm),
    behaviorNames: tiles.loadBehaviorNames(),
    tilesetToBin: tiles.loadTilesetAttrPaths(),
    layouts: tiles.loadLayouts(),
    checkpointsTs: fs.existsSync(CHECKPOINTS_TS) ? fs.readFileSync(CHECKPOINTS_TS, 'utf8') : '',
  };
  return envCache;
}

// ---- derived names --------------------------------------------------------------

const setupLabel = (cfg) => `${cfg.map}_EventScript_${cfg.stem}BeatSetup`;
const hideLabel = (cfg) => `${cfg.map}_EventScript_${cfg.stem}BeatHide`;
// JSON newline -> the \n escape, so a payload compares with the .string text.
const payload = (text) => text.replace(/\n/g, '\\n');
const uniq = (list) => [...new Set(list)];
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

// ---- lint (pure but for env()) --------------------------------------------------

// Returns one-line reasons; [] when the config may be scaffolded.
function lintConfig(cfg) {
  const out = [];
  const e = env();
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) return ['config must be a JSON object'];
  for (const k of Object.keys(cfg)) if (!CONFIG_KEYS.includes(k)) out.push(`unknown config key ${k}`);
  for (const k of REQUIRED_FIELDS) if (!isNonEmptyString(cfg[k])) out.push(`missing ${k}`);
  if (cfg.namesCause !== false) out.push('namesCause must be literally false (a beat never names its cause)');
  if (cfg.register !== undefined && (!REGISTERS.includes(cfg.register) || cfg.register === 'weather'))
    out.push(`register ${JSON.stringify(cfg.register)} is not ${REGISTERS.filter((r) => r !== 'weather').join('|')}`);
  if (cfg.shape !== undefined && !SHAPES.includes(cfg.shape)) out.push(`shape ${JSON.stringify(cfg.shape)} is not ${SHAPES.join('|')}`);
  if (isNonEmptyString(cfg.stem) && !/^[A-Z]\w*$/.test(cfg.stem)) out.push(`stem ${cfg.stem} must be a CamelCase word`);
  if (isNonEmptyString(cfg.id) && !/^[\w-]+$/.test(cfg.id)) out.push(`id ${cfg.id} must be [A-Za-z0-9_-]`);
  if (isNonEmptyString(cfg.map) && D1_MAP.test(cfg.map)) out.push(`map ${cfg.map} is D1-excluded (check_beats B3); d1Check cannot hold`);

  // seeFirst: check_beats SFV, run through its own crossCheck on a one-row fixture.
  if (isNonEmptyString(cfg.seeFirst)) {
    const fake = { id: cfg.id || 'new-beat', arc: 'v9.9 new_beat lint', register: 'place', map: cfg.map, playtests: [], seeFirst: cfg.seeFirst };
    const res = crossCheck([fake], { checkpointsTs: e.checkpointsTs, mapId: () => null, playtest: () => null, playtestNames: () => [] });
    for (const err of res.errors.filter((x) => x.id === 'SF' || x.id === 'SFV')) out.push(`seeFirst fails check_beats ${err.id}: ${err.msg}`);
  }

  // requires / endsWhen
  if (!Array.isArray(cfg.requires) || cfg.requires.length < 1) out.push('requires needs at least 1 entry (a beat with no gate is not a discovery)');
  for (const r of Array.isArray(cfg.requires) ? cfg.requires : []) {
    const keys = r && typeof r === 'object' ? Object.keys(r) : [];
    if (keys.length !== 1 || !['flag', 'trainer'].includes(keys[0])) out.push(`requires entry ${JSON.stringify(r)} must be {"flag": ...} or {"trainer": ...}`);
    else if (keys[0] === 'flag' && !e.flags.has(r.flag)) out.push(`requires flag ${r.flag} is not in include/constants/flags.h`);
    else if (keys[0] === 'trainer' && !e.trainers.has(r.trainer)) out.push(`requires trainer ${r.trainer} is not in include/constants/opponents.h`);
  }
  if (cfg.endsWhen !== undefined && !Array.isArray(cfg.endsWhen)) out.push('endsWhen must be an array');
  for (const r of Array.isArray(cfg.endsWhen) ? cfg.endsWhen : []) {
    const keys = r && typeof r === 'object' ? Object.keys(r) : [];
    if (keys.length !== 1 || keys[0] !== 'flag') out.push(`endsWhen entry ${JSON.stringify(r)} must be {"flag": ...}`);
    else if (!e.flags.has(r.flag)) out.push(`endsWhen flag ${r.flag} is not in include/constants/flags.h`);
  }

  // objects
  if (!Array.isArray(cfg.objects) || cfg.objects.length < 1) out.push('missing objects (at least 1)');
  const seenIds = new Set();
  const seenTiles = new Set();
  for (const o of Array.isArray(cfg.objects) ? cfg.objects : []) {
    const who = (o && o.localId) || JSON.stringify(o);
    if ('elevation' in o) out.push(`object ${who}: elevation comes from the map; remove the elevation key`);
    for (const k of Object.keys(o)) if (k !== 'elevation' && !OBJECT_KEYS.includes(k)) out.push(`object ${who}: unknown key ${k}`);
    if (!/^LOCALID_\w+$/.test(o.localId || '')) out.push(`object ${who}: localId must be LOCALID_*`);
    if (!e.gfx.has(o.gfx)) out.push(`object ${who}: gfx ${o.gfx} is not in include/constants/event_objects.h`);
    if (!e.movements.has(o.movement)) out.push(`object ${who}: movement ${o.movement} is not in include/constants/event_object_movement.h`);
    if (!Number.isInteger(o.x) || !Number.isInteger(o.y)) out.push(`object ${who}: x and y must be integers`);
    if (o.script !== undefined && !/^\w+$/.test(o.script)) out.push(`object ${who}: script must be a label`);
    if (!/^FLAG_TEMP_\w+$/.test(o.hideFlag || '')) out.push(`object ${who}: hideFlag ${o.hideFlag} is not FLAG_TEMP_* (a beat re-gates on every map load)`);
    else if (!e.flags.has(o.hideFlag)) out.push(`object ${who}: hideFlag ${o.hideFlag} is not in include/constants/flags.h`);
    if (seenIds.has(o.localId)) out.push(`object ${who}: localId repeats in the config`);
    seenIds.add(o.localId);
    if (seenTiles.has(`${o.x},${o.y}`)) out.push(`object ${who}: tile ${o.x},${o.y} repeats in the config`);
    seenTiles.add(`${o.x},${o.y}`);
  }

  if (cfg.layouts !== undefined && !(Array.isArray(cfg.layouts) && cfg.layouts.every((l) => typeof l === 'string')))
    out.push('layouts must be an array of LAYOUT_* ids');
  for (const l of Array.isArray(cfg.layouts) ? cfg.layouts : []) if (!e.layouts[l]) out.push(`layouts: ${l} is not in data/layouts/layouts.json`);

  if (cfg.talkScripts !== undefined && !(Array.isArray(cfg.talkScripts) && cfg.talkScripts.every((s) => /^\w+$/.test(s))))
    out.push('talkScripts must be an array of labels');
  if (cfg.shape === 'sound') {
    const s = cfg.sound || {};
    if (!e.songs.has(s.se)) out.push(`sound.se ${s.se} is not in include/constants/songs.h`);
    if (!Number.isInteger(s.delay) || s.delay < 1) out.push('sound.delay must be a positive integer (frames)');
  } else if (cfg.sound !== undefined) {
    out.push('sound is only for shape "sound"');
  }

  // texts
  if (cfg.texts !== undefined && (typeof cfg.texts !== 'object' || Array.isArray(cfg.texts))) out.push('texts must be an object of label -> text');
  for (const [label, text] of Object.entries(cfg.texts || {})) {
    if (!/^\w+_Text_\w+$/.test(label)) out.push(`texts ${label}: label must be <Map>_Text_<Name>`);
    if (typeof text !== 'string' || !text) {
      out.push(`texts ${label}: must be a non-empty string`);
      continue;
    }
    if (text.includes('$')) out.push(`texts ${label}: leave out the final $; new_beat adds it`);
    const forbidden = FORBIDDEN_TEXT.exec(text);
    if (forbidden) out.push(`texts ${label}: forbidden name ${JSON.stringify(forbidden[0])} (v3.6 rule: no {PLAYER}/player/birch/notebook/ink)`);
    const parts = [{ lineNo: 1, text: `${payload(text)}$` }];
    for (const ln of lostLines(parts, label)) out.push(`texts ${label}: line "${ln.text}" is drawn below the window (only a page's first break may be \\n, check_text_width)`);
    for (const ln of measure(parts, label)) {
      if (ln.text.length > MAX_CHARS) out.push(`texts ${label}: line "${ln.text}" is ${ln.text.length} chars (max ${MAX_CHARS})`);
      if (ln.width > MAX_WIDTH) out.push(`texts ${label}: line "${ln.text}" is ${ln.width}px (max ${MAX_WIDTH}, check_text_width)`);
    }
  }

  // skeleton inputs
  const sp = cfg.spawn || {};
  if (!Number.isInteger(sp.x) || !Number.isInteger(sp.y) || !FACINGS.includes(sp.facing)) out.push('missing spawn {x, y, facing}');
  if (!/^[\w-]+$/.test(cfg.playtestPrefix || '')) out.push('missing playtestPrefix ([A-Za-z0-9_-])');

  // beatsRow
  if (!cfg.beatsRow || typeof cfg.beatsRow !== 'object' || Array.isArray(cfg.beatsRow)) out.push('missing beatsRow');
  else
    for (const k of Object.keys(cfg.beatsRow)) {
      if (ROW_DERIVED.includes(k)) out.push(`beatsRow.${k} is derived; remove it from beatsRow`);
      else if (!ROW_FROM_CONFIG.includes(k)) out.push(`beatsRow.${k} is not supported by new_beat; add it to the row by hand`);
    }
  return out;
}

// ---- generators (pure) ----------------------------------------------------------

function genSetupLines(cfg) {
  const hide = hideLabel(cfg);
  const lines = [`${setupLabel(cfg)}::`];
  for (const r of cfg.requires)
    lines.push(r.flag ? `\tgoto_if_unset ${r.flag}, ${hide}` : `\tgoto_if_not_defeated ${r.trainer}, ${hide}`);
  for (const r of cfg.endsWhen || []) lines.push(`\tgoto_if_set ${r.flag}, ${hide}`);
  lines.push('\treturn', '', `${hide}::`);
  for (const f of uniq(cfg.objects.map((o) => o.hideFlag))) lines.push(`\tsetflag ${f}`);
  lines.push('\treturn');
  return lines;
}

function genTalkStub(cfg, label) {
  if (cfg.shape === 'sound')
    return [`${label}::`, '\tlock', `\tplayse ${cfg.sound.se}`, '\twaitse', `\tdelay ${cfg.sound.delay}`, '\trelease', '\tend'];
  return [`${label}::`, '\tlock', '\tfaceplayer', `\t@ ${TODO}: write the scene`, '\trelease', '\tend'];
}

const genTextStub = (label) => [`${label}:`, `\t.string "${TODO}$"`];

function genObject(o, elevation) {
  return {
    local_id: o.localId,
    graphics_id: o.gfx,
    x: o.x,
    y: o.y,
    elevation,
    movement_type: o.movement,
    movement_range_x: 0,
    movement_range_y: 0,
    trainer_type: 'TRAINER_TYPE_NONE',
    trainer_sight_or_berry_tree_id: '0',
    script: o.script || '0x0',
    flag: o.hideFlag,
  };
}

function genRow(cfg) {
  const src = { ...cfg.beatsRow, id: cfg.id, arc: cfg.arc, register: cfg.register, map: cfg.map, hideFlag: cfg.objects[0].hideFlag, seeFirst: cfg.seeFirst };
  const row = {};
  for (const k of ROW_ORDER) if (src[k] !== undefined) row[k] = src[k];
  return row;
}

// Parses the generated Setup block (not the config) into the skeleton gates.
function parseGates(setupLines) {
  const gates = [];
  for (const l of setupLines) {
    const m = /^\tgoto_if_(unset|not_defeated|set) (\w+),/.exec(l);
    if (m) gates.push({ kind: m[1], name: m[2] });
  }
  return gates;
}

function genSkeletons(cfg, mapIdName, setupLines) {
  const gates = parseGates(setupLines);
  const required = gates.filter((g) => g.kind !== 'set');
  const firstEnd = gates.find((g) => g.kind === 'set');
  const baseFlags = uniq([...(cfg.skeletonFlags || []), ...required.filter((g) => g.kind === 'unset').map((g) => g.name)]);
  const baseTrainers = uniq([...(cfg.skeletonDefeatedTrainers || []), ...required.filter((g) => g.kind === 'not_defeated').map((g) => g.name)]);
  const scenario = (flags, trainers) => {
    const s = { map: mapIdName, x: cfg.spawn.x, y: cfg.spawn.y };
    if (flags.length) s.flags = flags;
    if (cfg.skeletonVars && Object.keys(cfg.skeletonVars).length) s.vars = cfg.skeletonVars;
    if (trainers.length) s.defeatedTrainers = trainers;
    if (cfg.skeletonParty && cfg.skeletonParty.length) s.party = cfg.skeletonParty;
    return s;
  };
  const objects = (absent) => cfg.objects.map((o) => ({ expectObject: absent ? { id: o.localId, absent: true } : { id: o.localId } }));
  const wait = { waitFor: 'overworld', maxFrames: 120 };
  const p = cfg.playtestPrefix;
  const after = {
    name: `${p}-after`,
    checks: `${TODO}: ${cfg.seeFirst}`,
    scenario: scenario(baseFlags, baseTrainers),
    steps: [wait, { screenshot: `${p}-before-box-1` }, ...objects(false), { face: cfg.spawn.facing }, { talk: true },
      cfg.shape === 'sound' ? { expectSound: { song: cfg.sound.se } } : { expectBoxCount: 1 }],
  };
  const hidden = [wait, ...objects(true), { face: cfg.spawn.facing }, { talk: true }, { expectBoxCount: 0 }];
  const first = required[0];
  const ungated = {
    name: `${p}-ungated`,
    checks: `${TODO}: ${cfg.missPath}`,
    scenario: scenario(baseFlags.filter((f) => !(first.kind === 'unset' && f === first.name)),
      baseTrainers.filter((t) => !(first.kind === 'not_defeated' && t === first.name))),
    steps: hidden,
  };
  const out = [after, ungated];
  if (firstEnd)
    out.push({
      name: `${p}-ended`,
      checks: `${TODO}: ${firstEnd.name} set, the beat is over: ${cfg.missPath}`,
      scenario: scenario(uniq([...baseFlags, firstEnd.name]), baseTrainers),
      steps: hidden,
    });
  return out;
}

// ---- JSON-as-text helpers (pure) ------------------------------------------------

// Element spans of the JSON array whose `[` is at text[open]; elements must be objects.
function arraySpans(text, open) {
  const spans = [];
  let i = open + 1;
  for (;;) {
    while (i < text.length && /[\s,]/.test(text[i])) i++;
    if (text[i] === ']') return { spans, close: i };
    if (text[i] !== '{') throw new Error(`JSON array element at offset ${i} is not an object`);
    const start = i;
    let depth = 0;
    let inStr = false;
    for (; i < text.length; i++) {
      const c = text[i];
      if (inStr) {
        if (c === '\\') i++;
        else if (c === '"') inStr = false;
      } else if (c === '"') inStr = true;
      else if (c === '{' || c === '[') depth++;
      else if ((c === '}' || c === ']') && --depth === 0) {
        i++;
        break;
      }
    }
    spans.push({ start, end: i });
  }
}

const indentBlock = (text, indent) => text.split('\n').map((l) => indent + l).join('\n');

function appendElement(text, open, value) {
  const { spans, close } = arraySpans(text, open);
  const json = JSON.stringify(value, null, 2);
  if (spans.length) {
    const last = spans[spans.length - 1];
    const indent = text.slice(text.lastIndexOf('\n', last.start) + 1, last.start);
    return `${text.slice(0, last.end)},\n${indentBlock(json, indent)}${text.slice(last.end)}`;
  }
  const base = /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', open) + 1))[0];
  return `${text.slice(0, open + 1)}\n${indentBlock(json, `${base}  `)}\n${base}${text.slice(close)}`;
}

function removeElement(text, open, index) {
  const { spans, close } = arraySpans(text, open);
  const s = spans[index];
  if (index > 0) return text.slice(0, spans[index - 1].end) + text.slice(s.end);
  if (spans.length > 1) return text.slice(0, s.start) + text.slice(spans[1].start);
  return text.slice(0, open + 1) + text.slice(close);
}

// Moves element `from` to index `to` (an index in the array without it), keeping its
// text as is. For 2-space JSON arrays whose elements sit one per line run.
function moveElement(text, open, from, to) {
  if (from === to) return text;
  const { spans } = arraySpans(text, open);
  const elem = text.slice(spans[from].start, spans[from].end);
  const indent = text.slice(text.lastIndexOf('\n', spans[from].start) + 1, spans[from].start);
  const rest = removeElement(text, open, from);
  const after = arraySpans(rest, open).spans;
  if (to >= after.length) {
    const last = after[after.length - 1];
    return `${rest.slice(0, last.end)},\n${indent}${elem}${rest.slice(last.end)}`;
  }
  return `${rest.slice(0, after[to].start)}${elem},\n${indent}${rest.slice(after[to].start)}`;
}

// Puts the beat's regenerated objects and row back at their live indices (new_beat
// appends; a later beat on the same map or in beats.json sits after them in live).
function restorePositions(cfg, live, regen) {
  const out = { ...regen };
  const mapRel = mapJsonRel(cfg.map);
  const liveObjs = JSON.parse(live[mapRel]).object_events || [];
  const ids = cfg.objects.map((o) => o.localId).sort((a, b) => liveObjs.findIndex((x) => x.local_id === a) - liveObjs.findIndex((x) => x.local_id === b));
  for (const id of ids) {
    const from = (JSON.parse(out[mapRel]).object_events || []).findIndex((x) => x.local_id === id);
    out[mapRel] = moveElement(out[mapRel], objectEventsOpen(out[mapRel]), from, liveObjs.findIndex((x) => x.local_id === id));
  }
  const from = JSON.parse(out[BEATS_REL]).findIndex((r) => r.id === cfg.id);
  out[BEATS_REL] = moveElement(out[BEATS_REL], beatsOpen(out[BEATS_REL]), from, JSON.parse(live[BEATS_REL]).findIndex((r) => r.id === cfg.id));
  return out;
}

function objectEventsOpen(mapText) {
  const m = /"object_events"\s*:\s*\[/.exec(mapText);
  if (!m) throw new Refusal(['map.json has no "object_events" array']);
  return m.index + m[0].length - 1;
}

const beatsOpen = (beatsText) => beatsText.indexOf('[');

// ---- scripts.inc helpers (pure) -------------------------------------------------

const stripComment = (line) => (line.indexOf('@') >= 0 ? line.slice(0, line.indexOf('@')) : line);
const isLabelLine = (line) => /^\w+::?\s*$/.test(stripComment(line));

function findLabel(lines, label) {
  return lines.findIndex((l) => new RegExp(`^${label}::?\\s*$`).test(stripComment(l)));
}

// [start, end) of the OnTransition body and the index of its `end` line, or a refusal reason.
function onTransition(lines) {
  const ref = lines.map((l) => /^\s*map_script\s+MAP_SCRIPT_ON_TRANSITION\s*,\s*(\w+)/.exec(stripComment(l))).find(Boolean);
  if (!ref) return { error: 'map has no OnTransition; add map_script by hand' };
  const start = findLabel(lines, ref[1]);
  if (start < 0) return { error: `OnTransition label ${ref[1]} is not in scripts.inc` };
  for (let i = start + 1; i < lines.length; i++) {
    if (isLabelLine(lines[i])) break;
    if (stripComment(lines[i]).trim() === 'end') return { label: ref[1], start, endLine: i };
  }
  return { error: `OnTransition ${ref[1]} has no \`end\` before the next label; add the call by hand` };
}

const EXIT_DEPTH = 8;
const branch = (line) => {
  const m = /^(goto|call)(_if_\w+)?\s+(.*)$/.exec(stripComment(line).trim());
  if (!m) return null;
  const args = m[3].split(',').map((a) => a.trim()).filter(Boolean);
  return { cmd: m[1] + (m[2] || ''), kind: m[1], target: args[args.length - 1] };
};

// Rule R-EXIT. Returns { path, line } when ot's body can stop before its final
// `end` (line: index of the first such body line), else null. Pure.
function exitHazard(lines, ot) {
  let walk = null;
  // DFS over walkLabels edges from label; returns the rest of the path to `end` or null.
  const toEnd = (label, depth, seen) => {
    if (seen.has(label)) return null;
    seen.add(label);
    if (walk.stops.get(label) === 'end') return 'end';
    if (depth >= EXIT_DEPTH) return null;
    for (const [from, to, cmd] of walk.edges) {
      if (from !== label) continue;
      const rest = toEnd(to, depth + 1, seen);
      if (rest) return `${cmd} ${to} -> ${rest}`;
    }
    return null;
  };
  for (let i = ot.start + 1; i < ot.endLine; i++) {
    const b = branch(lines[i]);
    if (!b) continue;
    if (b.kind === 'goto') return { path: `${ot.label} -> ${b.cmd} ${b.target}`, line: i };
    walk = walkLabels(lines.join('\n'), [b.target]);
    if (walk.missing.length) continue; // defined outside this map (Common_EventScript_*): not followed
    const rest = toEnd(b.target, 1, new Set());
    if (rest) return { path: `${ot.label} -> ${b.cmd} ${b.target} -> ${rest}`, line: i };
  }
  return null;
}

// The existing Setup..Hide `return` lines, or null when the Setup label is absent.
function existingSetup(lines, cfg) {
  const s = findLabel(lines, setupLabel(cfg));
  if (s < 0) return null;
  const h = findLabel(lines, hideLabel(cfg));
  if (h < s) return lines.slice(s, s + 1);
  let r = h + 1;
  while (r < lines.length && stripComment(lines[r]).trim() !== 'return' && !isLabelLine(lines[r])) r++;
  return lines.slice(s, r + 1);
}

// Concatenated .string payload after a text label, without the final $.
function textPayload(lines, index) {
  let out = '';
  for (let i = index + 1; i < lines.length; i++) {
    const m = /^\s*\.string\s+"((?:\\.|[^"\\])*)"/.exec(lines[i]);
    if (!m) break;
    out += m[1];
  }
  return out.replace(/\$$/, '');
}

// ---- plan: config + tree texts -> new texts and per-block results ---------------

// texts: { [rel]: content } for touchedFiles(cfg). Returns { files, results, skeletons }
// or throws Refusal. results: [{ status: ADDED|SKIP, file, what }].
function planBeat(cfg, texts) {
  const e = env();
  const reasons = [];
  const results = [];
  const conflict = (what) => reasons.push(`conflict, not stacking: ${what} already present with different content`);
  const mapRel = mapJsonRel(cfg.map);
  const incRel = scriptsRel(cfg.map);
  for (const rel of touchedFiles(cfg)) if (typeof texts[rel] !== 'string') reasons.push(`${rel} not found`);
  if (reasons.length) throw new Refusal(reasons);

  // map.json objects
  let mapText = texts[mapRel];
  const map = JSON.parse(mapText);
  const layout = e.layouts[map.layout];
  if (!layout) throw new Refusal([`${mapRel}: layout ${map.layout} not in data/layouts/layouts.json`]);
  const incLines = texts[incRel].split('\n');
  const dests = tiles.collectDestinations(cfg.map, texts[incRel]).dests;
  const existing = map.object_events || [];
  for (const o of cfg.objects) {
    const tile = tiles.tileAt(layout, e.tilesetToBin, o.x, o.y);
    const problems = tile.error ? [tile.error] : tiles.tileProblems(tile, tile.elevation, e.behaviorNames);
    if (!tile.error)
      for (const id of cfg.layouts || []) {
        if (!e.layouts[id]) continue; // lintConfig refuses unknown ids
        const t = tiles.tileAt(e.layouts[id], e.tilesetToBin, o.x, o.y);
        for (const p of t.error ? [t.error] : tiles.tileProblems(t, tile.elevation, e.behaviorNames)) problems.push(`in ${id}: ${p}`);
        if (!t.error && t.elevation !== tile.elevation)
          problems.push(`elevation differs between layouts (${map.layout} e${tile.elevation}, ${id} e${t.elevation})`);
      }
    if (problems.length) {
      for (const p of problems) reasons.push(`object ${o.localId}: tile ${cfg.map} ${o.x},${o.y} refused: ${p}`);
      continue;
    }
    const gen = genObject(o, tile.elevation);
    const same = existing.find((x) => x.local_id === o.localId);
    if (same) {
      if (JSON.stringify(same) === JSON.stringify(gen)) results.push({ status: 'SKIP', file: mapRel, what: `object ${o.localId} (already present)` });
      else conflict(`object ${o.localId} in ${mapRel}`);
      continue;
    }
    const busy = [
      ...existing.filter((x) => x.x === o.x && x.y === o.y).map((x) => `object ${x.local_id || x.graphics_id}`),
      ...(map.warp_events || []).filter((w) => w.x === o.x && w.y === o.y).map((w) => `warp to ${w.dest_map}`),
      ...dests.filter((d) => d.x === o.x && d.y === o.y).map((d) => `${d.cmd} ${d.localid} (scripts.inc:${d.line})`),
    ];
    if (busy.length) {
      reasons.push(`object ${o.localId}: tile ${cfg.map} ${o.x},${o.y} refused: already holds ${busy.join(', ')}`);
      continue;
    }
    if (o.script && findLabel(incLines, o.script) < 0 && !(cfg.talkScripts || []).includes(o.script))
      reasons.push(`object ${o.localId}: script ${o.script} is neither in ${incRel} nor in talkScripts`);
    mapText = appendElement(mapText, objectEventsOpen(mapText), gen);
    results.push({ status: 'ADDED', file: mapRel, what: `object ${o.localId} (${o.x},${o.y} elevation ${tile.elevation} from map.bin)` });
  }

  // scripts.inc: OnTransition call
  const lines = incLines.slice();
  const ot = onTransition(lines);
  const setupLines = genSetupLines(cfg);
  if (ot.error) reasons.push(ot.error);
  else {
    const hazard = exitHazard(lines, ot);
    let at = -1;
    for (let i = ot.start + 1; i < ot.endLine && at < 0; i++) if (stripComment(lines[i]).trim() === `call ${setupLabel(cfg)}`) at = i;
    if (at >= 0 && hazard && at > hazard.line)
      reasons.push(`conflict, not stacking: call ${setupLabel(cfg)} in ${ot.label} sits below a line that can end the script; move it to the top (R-EXIT: ${hazard.path})`);
    else if (at >= 0) results.push({ status: 'SKIP', file: incRel, what: `call ${setupLabel(cfg)} in ${ot.label} (already present)` });
    else if (hazard) {
      lines.splice(ot.start + 1, 0, `\tcall ${setupLabel(cfg)}`);
      results.push({ status: 'ADDED', file: incRel, what: `call ${setupLabel(cfg)} at the top of ${ot.label} (R-EXIT: ${hazard.path})` });
    } else {
      lines.splice(ot.endLine, 0, `\tcall ${setupLabel(cfg)}`);
      results.push({ status: 'ADDED', file: incRel, what: `call ${setupLabel(cfg)} before ${ot.label}'s end` });
    }
  }

  // scripts.inc: Setup/Hide block and stubs, appended at the end
  const appended = [];
  const have = existingSetup(lines, cfg);
  if (have) {
    if (have.join('\n') === setupLines.join('\n')) results.push({ status: 'SKIP', file: incRel, what: `${setupLabel(cfg)} + ${hideLabel(cfg)} (already present)` });
    else conflict(`${setupLabel(cfg)} in ${incRel}`);
  } else if (findLabel(lines, hideLabel(cfg)) >= 0) {
    conflict(`${hideLabel(cfg)} in ${incRel}`);
  } else {
    appended.push([`@ new_beat:${cfg.id}`, ...setupLines]);
    results.push({ status: 'ADDED', file: incRel, what: `${setupLabel(cfg)} + ${hideLabel(cfg)}` });
  }
  for (const label of cfg.talkScripts || []) {
    if (findLabel(lines, label) >= 0) results.push({ status: 'SKIP', file: incRel, what: `talk script ${label} (already present, hand-written)` });
    else {
      appended.push(genTalkStub(cfg, label));
      results.push({ status: 'ADDED', file: incRel, what: `talk script ${label} (${cfg.shape === 'sound' ? 'sound stub' : `${TODO} talk stub`})` });
    }
  }
  for (const [label, text] of Object.entries(cfg.texts || {})) {
    const at = findLabel(lines, label);
    if (at < 0) {
      appended.push(genTextStub(label));
      results.push({ status: 'ADDED', file: incRel, what: `text ${label} (${TODO} stub)` });
    } else if (textPayload(lines, at) === payload(text)) results.push({ status: 'SKIP', file: incRel, what: `text ${label} (already present)` });
    else conflict(`text ${label} in ${incRel}`);
  }
  let incText = lines.join('\n');
  if (appended.length) {
    if (!incText.endsWith('\n')) incText += '\n';
    incText += appended.map((b) => `\n${b.join('\n')}\n`).join('');
  }

  // beats.json row
  let beatsText = texts[BEATS_REL];
  const row = genRow(cfg);
  for (const p of validateRows([row])) reasons.push(`beats row ${p.id}: ${p.msg}`);
  const rows = JSON.parse(beatsText);
  const sameRow = rows.find((r) => r.id === cfg.id);
  if (sameRow) {
    if (JSON.stringify(sameRow) === JSON.stringify(row)) results.push({ status: 'SKIP', file: BEATS_REL, what: `row ${cfg.id} (already present)` });
    else conflict(`row ${cfg.id} in ${BEATS_REL}`);
  } else {
    beatsText = appendElement(beatsText, beatsOpen(beatsText), row);
    results.push({ status: 'ADDED', file: BEATS_REL, what: `row ${cfg.id}` });
  }

  if (reasons.length) throw new Refusal(reasons);
  return {
    files: { [mapRel]: mapText, [incRel]: incText, [BEATS_REL]: beatsText },
    results,
    setupLines,
    skeletons: genSkeletons(cfg, map.id, setupLines),
  };
}

// ---- parity strip (pure) --------------------------------------------------------

// Removes the beat's objects, call line, Setup/Hide block (+1 trailing blank line)
// and row. Returns { texts, missing: [what could not be found] }.
function stripBeat(cfg, texts) {
  const out = { ...texts };
  const missing = [];
  const mapRel = mapJsonRel(cfg.map);
  for (const o of cfg.objects) {
    const objs = JSON.parse(out[mapRel]).object_events || [];
    const i = objs.findIndex((x) => x.local_id === o.localId);
    if (i < 0) missing.push(`object ${o.localId} not in live ${mapRel}`);
    else out[mapRel] = removeElement(out[mapRel], objectEventsOpen(out[mapRel]), i);
  }
  const incRel = scriptsRel(cfg.map);
  const lines = out[incRel].split('\n');
  const call = lines.indexOf(`\tcall ${setupLabel(cfg)}`);
  if (call < 0) missing.push(`\`call ${setupLabel(cfg)}\` not in live ${incRel}`);
  else lines.splice(call, 1);
  const have = existingSetup(lines, cfg);
  if (!have) missing.push(`${setupLabel(cfg)} not in live ${incRel}`);
  else {
    const s = findLabel(lines, setupLabel(cfg));
    lines.splice(s, have.length + (lines[s + have.length] === '' ? 1 : 0));
  }
  out[incRel] = lines.join('\n');
  const rows = JSON.parse(out[BEATS_REL]);
  const r = rows.findIndex((x) => x.id === cfg.id);
  if (r < 0) missing.push(`row ${cfg.id} not in live ${BEATS_REL}`);
  else out[BEATS_REL] = removeElement(out[BEATS_REL], beatsOpen(out[BEATS_REL]), r);
  return { texts: out, missing };
}

// ---- disk -----------------------------------------------------------------------

const readTree = (root, rels) => Object.fromEntries(rels.map((rel) => {
  const f = path.join(root, rel);
  return [rel, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : undefined];
}));

function writeTree(root, files) {
  for (const [rel, text] of Object.entries(files)) {
    const f = path.join(root, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) fs.writeFileSync(f, text);
  }
}

function copyLive(dir, rels) {
  for (const rel of rels) {
    const dst = path.join(dir, rel);
    if (fs.existsSync(dst)) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(ROOT, rel), dst);
  }
}

function loadConfig(file) {
  return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
}

const tmpDir = (tag) => fs.mkdtempSync(path.join(os.tmpdir(), `new_beat-${tag}-`));

// Line diff (LCS on the region between the common prefix and suffix), 2 lines of context.
function diffLines(rel, a, b) {
  const A = a.split('\n');
  const B = b.split('\n');
  let p = 0;
  while (p < A.length && p < B.length && A[p] === B[p]) p++;
  let s = 0;
  while (s < A.length - p && s < B.length - p && A[A.length - 1 - s] === B[B.length - 1 - s]) s++;
  const a2 = A.slice(p, A.length - s);
  const b2 = B.slice(p, B.length - s);
  const w = b2.length + 1;
  const dp = new Uint32Array((a2.length + 1) * w);
  for (let i = a2.length - 1; i >= 0; i--)
    for (let j = b2.length - 1; j >= 0; j--)
      dp[i * w + j] = a2[i] === b2[j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
  const ops = A.slice(0, p).map((l) => [' ', l]);
  let i = 0;
  let j = 0;
  while (i < a2.length || j < b2.length) {
    if (i < a2.length && j < b2.length && a2[i] === b2[j]) ops.push([' ', a2[i++], j++]);
    else if (j < b2.length && (i >= a2.length || dp[i * w + j + 1] >= dp[(i + 1) * w + j])) ops.push(['+', b2[j++]]);
    else ops.push(['-', a2[i++]]);
  }
  for (const l of A.slice(A.length - s)) ops.push([' ', l]);
  const out = [`--- ${rel}`, `+++ ${rel} (new_beat)`];
  let oldNo = 1;
  let last = -10;
  ops.forEach(([op, line], k) => {
    const near = ops.slice(Math.max(0, k - 2), k + 3).some((o) => o[0] !== ' ');
    if (op === ' ' && !near) {
      oldNo++;
      return;
    }
    if (k !== last + 1) out.push(`@@ line ${oldNo} @@`);
    out.push(`${op}${line}`);
    last = k;
    if (op !== '+') oldNo++;
  });
  return out.join('\n');
}

// ---- parity ---------------------------------------------------------------------

// Strips the beat from a temp copy of the live files, regenerates it, and compares.
// Returns { ok, lines } (lines: output; failures start "new_beat parity FAIL:").
function parity(cfg) {
  const lines = [];
  const fail = (msg) => {
    lines.push(`new_beat parity FAIL: ${cfg.id}: ${msg}`);
    return { ok: false, lines };
  };
  const lint = lintConfig(cfg);
  if (lint.length) return fail(`config refused: ${lint.join('; ')}`);
  const rels = touchedFiles(cfg);
  const live = readTree(ROOT, rels);
  const stripped = stripBeat(cfg, live);
  if (stripped.missing.length) return fail(`cannot strip the live beat: ${stripped.missing.join('; ')}`);
  const dir = tmpDir('parity');
  try {
    writeTree(dir, stripped.texts);
    let plan;
    try {
      plan = planBeat(cfg, readTree(dir, rels));
    } catch (err) {
      if (err instanceof Refusal) return fail(`regenerating refused: ${err.reasons.join('; ')}`);
      throw err;
    }
    writeTree(dir, plan.files);
    const regen = readTree(dir, rels);
    const mapRel = mapJsonRel(cfg.map);
    const incRel = scriptsRel(cfg.map);
    const placed = restorePositions(cfg, live, regen);
    const moved = rels.filter((rel) => placed[rel] !== regen[rel]);
    if (moved.length) lines.push(`new_beat parity: ${moved.join(', ')}: regenerated elements moved back to their live index before the byte compare (a later beat follows them)`);
    if (placed[mapRel] !== live[mapRel]) return fail(`${mapRel} differs from live:\n${diffLines(mapRel, live[mapRel], placed[mapRel])}`);
    if (placed[BEATS_REL] !== live[BEATS_REL]) return fail(`${BEATS_REL} differs from live:\n${diffLines(BEATS_REL, live[BEATS_REL], placed[BEATS_REL])}`);
    const liveBlock = existingSetup(live[incRel].split('\n'), cfg);
    const regenLines = regen[incRel].split('\n');
    const regenBlock = existingSetup(regenLines, cfg);
    if (!regenBlock || regenBlock.join('\n') !== liveBlock.join('\n'))
      return fail(`Setup/Hide differs from live:\n${diffLines(incRel, liveBlock.join('\n'), (regenBlock || []).join('\n'))}`);
    const ot = onTransition(regenLines);
    if (ot.error) return fail(ot.error);
    const hazard = exitHazard(regenLines, ot);
    if (hazard && regenLines[ot.start + 1] !== `\tcall ${setupLabel(cfg)}`) return fail(`call ${setupLabel(cfg)} is not at the top of ${ot.label} (R-EXIT: ${hazard.path})`);
    if (!hazard && regenLines[ot.endLine - 1] !== `\tcall ${setupLabel(cfg)}`) return fail(`call ${setupLabel(cfg)} is not immediately before ${ot.label}'s end`);
    const liveAt = findLabel(live[incRel].split('\n'), setupLabel(cfg)) + 1;
    const regenAt = findLabel(regenLines, setupLabel(cfg)) + 1;
    lines.push(`new_beat parity: Setup/Hide at ${incRel}:${regenAt} (appended after an @ new_beat marker) vs live :${liveAt}; position is not compared`);

    // Rerun on the regenerated tree: every block SKIP, no byte changes.
    const again = planBeat(cfg, regen);
    const added = again.results.filter((r) => r.status !== 'SKIP');
    if (added.length) return fail(`rerun is not a no-op: ${added.map((r) => r.what).join('; ')}`);
    for (const rel of rels) if (again.files[rel] !== regen[rel]) return fail(`rerun changed ${rel}`);

    // Apply to an unmodified copy of the live tree: every block SKIP, zero bytes changed.
    const onLive = planBeat(cfg, live);
    const liveAdded = onLive.results.filter((r) => r.status !== 'SKIP');
    if (liveAdded.length) return fail(`applying to the live tree is not a no-op: ${liveAdded.map((r) => r.what).join('; ')}`);
    for (const rel of rels) if (onLive.files[rel] !== live[rel]) return fail(`applying to the live tree changed ${rel}`);

    lines.push(`new_beat parity: ${cfg.id} OK (map.json, beats.json byte-identical; Setup/Hide ${regenBlock.length} lines identical; rerun 0 changes)`);
    return { ok: true, lines };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ---- lint-todos -----------------------------------------------------------------

// A stub or skeleton that leaked into the live tree. Returns problem strings.
function lintTodos(root = ROOT) {
  const out = [];
  const ptDir = path.join(root, 'playtests');
  for (const f of fs.existsSync(ptDir) ? fs.readdirSync(ptDir).filter((n) => n.endsWith('.json')).sort() : []) {
    let checks = '';
    try {
      checks = JSON.parse(fs.readFileSync(path.join(ptDir, f), 'utf8')).checks || '';
    } catch {
      continue; // check_playtest reports unparsable playtests
    }
    if (typeof checks === 'string' && checks.startsWith(TODO)) out.push(`playtests/${f}: checks still starts with ${TODO}; write the real playtest`);
  }
  const mapsDir = path.join(root, 'data/maps');
  for (const m of fs.existsSync(mapsDir) ? fs.readdirSync(mapsDir).sort() : []) {
    const f = path.join(mapsDir, m, 'scripts.inc');
    if (!fs.existsSync(f)) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      if (l.includes(TODO)) out.push(`data/maps/${m}/scripts.inc:${i + 1}: ${TODO} stub left in the live tree`);
    });
  }
  return out;
}

// ---- selftest -------------------------------------------------------------------

function selftest() {
  const fail = (msg) => {
    console.error(`new_beat: selftest FAILED: ${msg}`);
    process.exit(1);
  };
  const v314 = loadConfig(path.join(CONFIGS_DIR, 'v314-mine-to-give.json'));
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const self = path.join(__dirname, 'new_beat.cjs');
  const scratch = tmpDir('selftest');
  const run = (args) => {
    const r = spawnSync(process.execPath, [self, ...args], { encoding: 'utf8' });
    return { code: r.status, out: `${r.stdout}${r.stderr}`.trim() };
  };
  // Writes cfg to scratch, runs it with --out <fresh dir> (optionally pre-seeded), expects exit 1 + reason.
  let n = 0;
  const plant = (label, cfg, want, { seed, mode = '--out' } = {}) => {
    n++;
    const cfgFile = path.join(scratch, `plant-${n}.json`);
    fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2));
    const out = path.join(scratch, `out-${n}`);
    if (seed) writeTree(out, seed);
    const r = run(mode === '--parity' ? [cfgFile, '--parity'] : [cfgFile, '--out', out]);
    if (r.code === 0) fail(`plant ${n} (${label}) exited 0:\n${r.out}`);
    const hit = r.out.split('\n').find((l) => want.test(l));
    if (!hit) fail(`plant ${n} (${label}) did not print ${want}:\n${r.out}`);
    if (mode !== '--parity' && fs.existsSync(path.join(out, 'playtests'))) fail(`plant ${n} (${label}) wrote skeletons despite refusing`);
    console.log(`new_beat: plant ${n} (${label}) refused: ${hit}`);
  };

  try {
    // 1-6: the planted failures.
    const noSeeFirst = clone(v314);
    delete noSeeFirst.seeFirst;
    plant('no seeFirst', noSeeFirst, /^missing seeFirst$/);
    const birch = clone(v314);
    birch.texts.MossdeepCity_Text_CharmWrenMine = 'BIRCH said it was mine.';
    plant('BIRCH in a text', birch, /forbidden name "BIRCH"/);
    const wall = clone(v314);
    wall.objects[0].x = 35;
    wall.objects[0].y = 27;
    plant('DOLL on the 35,27 wall', wall, /DOLL: tile MossdeepCity 35,27 refused: collision 1/,
      { seed: stripBeat(v314, readTree(ROOT, touchedFiles(v314))).texts });
    const elev = clone(v314);
    elev.objects[0].elevation = 3;
    plant('DOLL elevation 3', elev, /elevation comes from the map/);
    const renamed = clone(v314);
    renamed.objects[0].localId = 'LOCALID_MOSSDEEP_CHARM_DOL';
    plant('parity, DOLL localId renamed', renamed, /^new_beat parity FAIL: .*LOCALID_MOSSDEEP_CHARM_DOL not in live/, { mode: '--parity' });
    const gfx = clone(v314);
    gfx.objects[1].gfx = 'OBJ_EVENT_GFX_AQUA_MEMBER_F';
    plant('GRUNT gfx changed over the live GRUNT', gfx, /^conflict, not stacking: object LOCALID_MOSSDEEP_CHARM_GRUNT/);
    const nope = clone(v314);
    nope.layouts = ['LAYOUT_NOPE'];
    plant('layouts LAYOUT_NOPE', nope, /^layouts: LAYOUT_NOPE is not in data\/layouts\/layouts\.json$/);
    // No live map has a tile that only one of its layouts blocks (Sootopolis's two differ in water
    // type only), so these list a real layout of another map over the v3.14 tiles.
    const seed = stripBeat(v314, readTree(ROOT, touchedFiles(v314))).texts;
    const wallIn = clone(v314);
    wallIn.layouts = ['LAYOUT_ROUTE104'];
    plant('DOLL 34,26 is a wall in a listed layout', wallIn, /DOLL: tile MossdeepCity 34,26 refused: in LAYOUT_ROUTE104: collision 1/, { seed });
    const elevIn = clone(v314);
    elevIn.layouts = ['LAYOUT_LILYCOVE_CITY'];
    plant('DOLL 34,26 elevation 3 in a listed layout', elevIn, /DOLL: tile MossdeepCity 34,26 refused: elevation differs between layouts \(LAYOUT_MOSSDEEP_CITY e5, LAYOUT_LILYCOVE_CITY e3\)/, { seed });

    // R-EXIT plants on a stripped v3.14 tree whose OnTransition can end early.
    const incRel = scriptsRel(v314.map);
    const call = `\tcall ${setupLabel(v314)}`;
    const exitPlant = (label, otLine, extra, want) => {
      const texts = { ...seed };
      const lines = texts[incRel].split('\n');
      const ot = onTransition(lines);
      lines.splice(ot.endLine, 0, otLine);
      texts[incRel] = `${lines.join('\n')}\n${extra}\n`;
      const res = planBeat(v314, texts);
      const outLines = res.files[incRel].split('\n');
      const top = outLines[onTransition(outLines).start + 1];
      const added = res.results.find((r) => r.what.startsWith(call.trim()));
      if (top !== call || !added || added.status !== 'ADDED' || !want.test(added.what)) fail(`R-EXIT plant (${label}): call not at the top: first line ${JSON.stringify(top)}, ${added && added.what}`);
      const again = planBeat(v314, res.files);
      if (again.results.some((r) => r.status !== 'SKIP')) fail(`R-EXIT plant (${label}): rerun is not all SKIP`);
      const below = { ...texts, [incRel]: texts[incRel].replace(otLine, `${otLine}\n${call}`) };
      try {
        planBeat(v314, below);
        fail(`R-EXIT plant (${label}): a call below the hazard line was accepted`);
      } catch (err) {
        if (!(err instanceof Refusal) || !err.reasons.some((r) => /sits below a line that can end the script/.test(r))) throw err;
      }
      console.log(`new_beat: R-EXIT plant (${label}) detected: ${added.what}; rerun SKIP; a call below it refused`);
    };
    exitPlant('call_if_eq a subroutine that ends',
      '\tcall_if_eq VAR_TEMP_1, 1, MossdeepCity_EventScript_SelftestExit',
      'MossdeepCity_EventScript_SelftestExit::\n\tsetvar VAR_TEMP_2, 1\n\tend',
      /R-EXIT: MossdeepCity_OnTransition -> call_if_eq MossdeepCity_EventScript_SelftestExit -> end\)$/);
    exitPlant('goto_if_set a label that ends',
      '\tgoto_if_set FLAG_TEMP_5, MossdeepCity_EventScript_SelftestSkip',
      'MossdeepCity_EventScript_SelftestSkip::\n\tend',
      /R-EXIT: MossdeepCity_OnTransition -> goto_if_set MossdeepCity_EventScript_SelftestSkip\)$/);
    exitPlant('call a subroutine whose goto_if target ends',
      '\tcall MossdeepCity_EventScript_SelftestDeep',
      'MossdeepCity_EventScript_SelftestDeep::\n\tgoto_if_set FLAG_TEMP_5, MossdeepCity_EventScript_SelftestDeepEnd\n\treturn\n\nMossdeepCity_EventScript_SelftestDeepEnd::\n\tend',
      /-> call MossdeepCity_EventScript_SelftestDeep -> goto_if_set MossdeepCity_EventScript_SelftestDeepEnd -> end\)$/);

    // Sound-shape fixture on a temp copy: stub shape, skeleton screenshot order, rerun no-op.
    const sound = loadConfig(path.join(CONFIGS_DIR, 'selftest-sound.json'));
    if (!sound.id.startsWith('selftest-')) fail('selftest-sound.json id must start with "selftest-"');
    const lint = lintConfig(sound);
    if (lint.length) fail(`selftest-sound.json refused: ${lint.join('; ')}`);
    const srcTexts = readTree(ROOT, touchedFiles(sound));
    const plan = planBeat(sound, srcTexts);
    if (plan.results.some((r) => r.status !== 'ADDED')) fail(`sound fixture: expected every block ADDED: ${plan.results.map((r) => `${r.status} ${r.what}`).join('; ')}`);
    const inc = plan.files[scriptsRel(sound.map)];
    const stub = inc.slice(inc.indexOf(`${sound.talkScripts[0]}::`));
    if (!/\tplayse SE_M_SKETCH\n\twaitse\n\tdelay 30\n/.test(stub) || /msgbox/.test(stub)) fail(`sound stub must playse/waitse/delay with no msgbox:\n${stub}`);
    const after = plan.skeletons.find((s) => s.name.endsWith('-after'));
    const shot = after.steps.findIndex((s) => 'screenshot' in s);
    const talk = after.steps.findIndex((s) => 'talk' in s);
    if (shot < 0 || shot > talk) fail('skeleton after: the screenshot step must come before talk');
    if (!after.steps.some((s) => s.expectSound && s.expectSound.song === 'SE_M_SKETCH')) fail('skeleton after: sound shape needs expectSound');
    const ungated = plan.skeletons.find((s) => s.name.endsWith('-ungated'));
    if (ungated.scenario.flags && ungated.scenario.flags.includes('FLAG_BADGE07_GET')) fail('skeleton ungated must drop the first gate flag');
    if (!plan.skeletons.every((s) => s.checks.startsWith(`${TODO}: `))) fail(`every skeleton's checks must start "${TODO}: "`);
    const again = planBeat(sound, plan.files);
    if (again.results.some((r) => r.status !== 'SKIP') || touchedFiles(sound).some((rel) => again.files[rel] !== plan.files[rel]))
      fail('sound fixture: a second run must SKIP every block and change nothing');
    console.log(`new_beat: sound fixture OK (${plan.results.length} blocks ADDED to a temp ${sound.map}; stub playse/waitse/delay, no msgbox; screenshot before talk; rerun all SKIP)`);

    // lint-todos sees a leaked skeleton and a leaked stub.
    const leak = path.join(scratch, 'leak');
    writeTree(leak, { 'playtests/x.json': JSON.stringify(after), 'data/maps/X/scripts.inc': `${inc}\n${genTextStub('X_Text_Leak').join('\n')}\n` });
    const todos = lintTodos(leak);
    if (!todos.some((t) => t.startsWith('playtests/x.json')) || !todos.some((t) => t.startsWith('data/maps/X/scripts.inc'))) fail(`lint-todos missed a leak: ${todos.join('; ')}`);
    console.log(`new_beat: lint-todos plant OK (${todos.length} leak(s) found in a temp tree)`);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }

  const p = parity(v314);
  for (const l of p.lines) console.log(l);
  if (!p.ok) fail('v3.14 parity');
  console.log(`new_beat: selftest ok (${n} plants refused, 3 R-EXIT plants, sound fixture, parity)`);
}

// ---- main -----------------------------------------------------------------------

function printResults(results) {
  for (const r of results) console.log(`${r.status.padEnd(5)} ${r.file}: ${r.what}`);
}

function main() {
  const args = process.argv.slice(2);
  const usage = () => {
    console.error('Usage: node scripts/new_beat.cjs <config> (--out <dir> | --dry-run | --live --out <dir> | --parity) | --lint-todos | --selftest');
    process.exit(1);
  };
  if (args.includes('--selftest')) return selftest();
  if (args.includes('--lint-todos')) {
    const problems = lintTodos();
    for (const p of problems) console.error(`new_beat --lint-todos: ${p}`);
    if (problems.length) process.exit(1);
    console.log(`new_beat --lint-todos: OK (no ${TODO} in playtests/*.json checks or data/maps/**/scripts.inc)`);
    return;
  }
  const outAt = args.indexOf('--out');
  const outDir = outAt >= 0 ? args[outAt + 1] : null;
  const configPath = args.find((a, i) => !a.startsWith('--') && (outAt < 0 || i !== outAt + 1));
  if (!configPath || (outAt >= 0 && !outDir)) usage();
  const cfg = loadConfig(configPath);

  if (args.includes('--parity')) {
    const p = parity(cfg);
    for (const l of p.lines) (p.ok ? console.log : console.error)(l);
    process.exit(p.ok ? 0 : 1);
  }

  const lint = lintConfig(cfg);
  if (lint.length) {
    for (const l of lint) console.error(l);
    process.exit(1);
  }
  const dryRun = args.includes('--dry-run');
  const live = args.includes('--live');
  if (!dryRun && !outDir) usage();
  const skeletonDir = outDir && path.resolve(outDir, 'playtests');
  if (skeletonDir && skeletonDir === path.join(ROOT, 'playtests')) {
    console.error('refusing to write skeletons into pokeemerald/playtests/; pass another --out dir');
    process.exit(1);
  }
  const treeRoot = live || dryRun ? ROOT : path.resolve(outDir);
  const rels = touchedFiles(cfg);
  if (!live && !dryRun) copyLive(treeRoot, rels);
  const before = readTree(treeRoot, rels);
  let plan;
  try {
    plan = planBeat(cfg, before);
  } catch (err) {
    if (!(err instanceof Refusal)) throw err;
    for (const l of err.reasons) console.error(l);
    process.exit(1);
  }
  printResults(plan.results);
  if (dryRun) {
    for (const rel of rels) if (plan.files[rel] !== before[rel]) console.log(diffLines(rel, before[rel], plan.files[rel]));
    for (const s of plan.skeletons) console.log(`(skeleton) playtests/${s.name}.json`);
    console.log('Dry run complete; no files written.');
    return;
  }
  writeTree(treeRoot, plan.files);
  writeTree(path.resolve(outDir), Object.fromEntries(plan.skeletons.map((s) => [`playtests/${s.name}.json`, `${JSON.stringify(s, null, 2)}\n`])));
  for (const s of plan.skeletons) console.log(`WROTE ${path.join(outDir, 'playtests', `${s.name}.json`)} (failing ${TODO} skeleton)`);
}

module.exports = { lintConfig, planBeat, exitHazard, onTransition, stripBeat, parity, lintTodos, genSetupLines, genSkeletons, genRow, parseGates, appendElement, removeElement, arraySpans };

if (require.main === module) main();
