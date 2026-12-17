#!/usr/bin/env node
'use strict';

// Intent invariants (C411): the build enforces memory/strategy-notes.md "Intent invariants
// (do not 'fix')". Each rule guards one deliberate oddity a tidy or bug report may want to
// repair. The prose in strategy-notes stays the source of the reason; this file only fails
// the build when the code drifts from it.
//
//   I1  Victory Road challenger faces DOWN on re-entry (v3.16, C408): the label
//       VictoryRoad_1F_EventScript_StepsAsideMoved sets MOVEMENT_TYPE_FACE_DOWN on
//       LOCALID_VICTORY_ROAD_CHALLENGER, and nothing in that label says faceplayer or FACE_UP.
//   I2  The "two" on Steven's shelf is never explained (v3.13, C401): RockDisplayNewest shows
//       Text_NewestSpaceHoldsTwo, that text still says "two", and no other text label in
//       MossdeepCity_StevensHouse/scripts.inc says "two" (word, any case).
//   I3  The Mt. Pyre lantern is never put out (v3.11, C394): the OBJ_EVENT_GFX_GRAVE_LANTERN
//       object stays in MtPyre_Summit/map.json; no `removeobject` of its local id anywhere in
//       the scripts, and its hide flag is set only on the paths allowlisted below.
//   I4  WREN's peg stays empty (v3.6/v3.14): the FortreeCity text "That peg stays empty now."
//       is shown by a msgbox/message, and FLAG_MOSSDEEP_WREN_GAVE_CHARM is never cleared
//       (`clearflag` in data/, FlagClear in src/).
//   I5  The page-3 "…?" is never answered (D1, C353), by proxy: the set of ROM source files
//       (data/, src/, include/) naming FLAG_LILYCOVE_GLIGAR_DOUBT equals I5_READERS. A new
//       reader fails, so someone asks the D1 question before it ships; a vanished one fails too.
//   I6  DAX's self-given title is intent (v3.17, C414): he fights as "COOLTRAINER DAX" with the
//       Mauville Youngster portrait. scripts/trainer_configs/scene_dax.json keeps "name": "DAX"
//       + "pic": "TRAINER_PIC_YOUNGSTER", the [SCENE_TRAINER_DAX] row in
//       src/data/scene_trainer_parties.h keeps TRAINER_PIC_YOUNGSTER, TRAINER_SCENE's class in
//       src/data/trainers.h stays TRAINER_CLASS_COOLTRAINER, and VictoryRoad_B1F keeps the exact
//       defeat line (the same boast, not growth). A "fix" to a Cooltrainer pic or a Youngster
//       class fails.
//   I7  The raft elder never pictures page 3 (v3.18, C415; D1 by species and place): the
//       PacifidlogTown fallback "I can't picture that one.\nKeep it close." stays verbatim, and
//       src/field_specials.c keeps SPECIES_GLIGAR_HOENN in sRaftElderUnpicturedSpecies and
//       MAPSEC_GRANITE_CAVE in sRaftElderUnpicturedPlaces. A "fix" that lets her name where the
//       page-3 GLIGAR was born fails.
//   I8  The blackout ends once (v3.19, C418): nothing in data/, src/ or include/ clears
//       FLAG_MAUVILLE_BLACKOUT_ENDED (no clearflag, no FlagClear), and
//       NewMauville_Inside_Text_SomeoneLaughed is shown by exactly one msgbox/message in the
//       whole tree. A replayable blackout or a second laugh fails.
//   I9  The sky wakes in silence (C427, saga walk step 3): SkyPillar_Top_EventScript_Rayquaza
//       and its two outcome labels (EnhancedDefeatedRayquaza, EnhancedRanFromRayquaza) show no
//       msgbox/message and have no ShakeCamera, LegendMacro_ScreenShake, SE_M_DETECT, playse,
//       setweather or doweather; the encounter label still plays SPECIES_RAYQUAZA's cry. Land
//       and sea had the quake; a storm, a shake or a narration box at the summit fails.
//   I10 Home never mentions the saga (v3.20 "Fold this sheet", C430): LittlerootTown_Text_MomFoldThisSheet
//       exists and says nothing of rain, sky, storm, a legend, ink or a champion;
//       LittlerootTown_EventScript_MomLaundry shows exactly one msgbox and has no setweather,
//       playfanfare or giveitem (the heal stays silent: no jingle, no gift); and
//       LittlerootTown_EventScript_TrySetupLaundry reads BOTH FLAG_CAUGHT_RAYQUAZA_GUARDIAN and
//       FLAG_DEFEATED_RAYQUAZA_GUARDIAN (a beaten sky gets the same breather as a caught one).
//
// Usage: node scripts/check_intent.cjs [--selftest]   (`make check_intent`, in check_all)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const I1_FILE = 'data/maps/VictoryRoad_1F/scripts.inc';
const I1_LABEL = 'VictoryRoad_1F_EventScript_StepsAsideMoved';
const I1_LINE = 'setobjectmovementtype LOCALID_VICTORY_ROAD_CHALLENGER, MOVEMENT_TYPE_FACE_DOWN';

const I2_FILE = 'data/maps/MossdeepCity_StevensHouse/scripts.inc';
const I2_SCRIPT = 'MossdeepCity_StevensHouse_EventScript_RockDisplayNewest';
const I2_TEXT = 'MossdeepCity_StevensHouse_Text_NewestSpaceHoldsTwo';
// Other text labels in that file allowed to say "two" (label -> reason). None at C411.
const I2_ALLOW = {};

const I3_MAP = 'data/maps/MtPyre_Summit/map.json';
const I3_SCRIPTS = 'data/maps/MtPyre_Summit/scripts.inc';
const I3_GFX = 'OBJ_EVENT_GFX_GRAVE_LANTERN';
// The hide flag is a FLAG_TEMP_* (C411: FLAG_TEMP_1), which only means this object on this map,
// so a setflag of it counts only in MtPyre_Summit/scripts.inc. "<label>" -> reason.
const I3_HIDE_ALLOW = {
  MtPyre_Summit_EventScript_HideStillWarmLantern: 'ON_TRANSITION, only while VAR_MT_PYRE_STATE is 0: hidden BEFORE the orb theft, so it first appears after it (playtests/mt-pyre-lantern-before-theft.json; -after-theft keeps it visible)',
};

const I4_FILE = 'data/maps/FortreeCity/scripts.inc';
const I4_STRING = 'That peg stays empty now.';
const I4_FLAG = 'FLAG_MOSSDEEP_WREN_GAVE_CHARM';

const I5_FLAG = 'FLAG_LILYCOVE_GLIGAR_DOUBT';
// file -> role. The only ROM sources allowed to name the page-3 doubt flag (C411 grep).
const I5_READERS = {
  'include/constants/flags.h': 'the define (0x2E)',
  'data/maps/LilycoveCity/scripts.inc': 'the writer: the old woman sets it, then her own follow-up line reads it',
  'data/maps/Route104/scripts.inc': 'the Lotad student repeats the doubt back ("?"): asks, never answers',
  'data/maps/LittlerootTown_ProfessorBirchsLab/scripts.inc': 'Birch\'s bookshelf copy shows the question mark: echoes, never answers',
  'data/maps/Route106/scripts.inc': 'a comment saying the tide hiker deliberately does NOT read it',
  'src/match_call.c': 'Field Notes page 3 prints the player\'s own doubt line',
};

const I6_CONFIG = 'scripts/trainer_configs/scene_dax.json';
const I6_PARTIES = 'src/data/scene_trainer_parties.h';
const I6_TRAINERS = 'src/data/trainers.h';
const I6_SCRIPTS = 'data/maps/VictoryRoad_B1F/scripts.inc';
const I6_PIC = 'TRAINER_PIC_YOUNGSTER';
const I6_CLASS = 'TRAINER_CLASS_COOLTRAINER';
const I6_DEFEAT = ['.string "I studied every fight\\n"', '.string "you had. Just not this one.$"'];

const I7_SCRIPTS = 'data/maps/PacifidlogTown/scripts.inc';
const I7_FALLBACK = ['.string "I can\'t picture that one.\\n"', '.string "Keep it close.$"'];
const I7_SPECIAL = 'src/field_specials.c';
const I7_TABLES = { sRaftElderUnpicturedSpecies: 'SPECIES_GLIGAR_HOENN', sRaftElderUnpicturedPlaces: 'MAPSEC_GRANITE_CAVE' };

const I8_FLAG = 'FLAG_MAUVILLE_BLACKOUT_ENDED';
const I8_TEXT = 'NewMauville_Inside_Text_SomeoneLaughed';
const I8_SCRIPTS = 'data/maps/NewMauville_Inside/scripts.inc';

const I9_FILE = 'data/maps/SkyPillar_Top/scripts.inc';
const I9_LABELS = ['SkyPillar_Top_EventScript_Rayquaza', 'SkyPillar_Top_EventScript_EnhancedDefeatedRayquaza', 'SkyPillar_Top_EventScript_EnhancedRanFromRayquaza'];
const I9_FORBID = /^(msgbox|message|setweather|doweather|playse|LegendMacro_ScreenShake)\b|\bShakeCamera\b|\bSE_M_DETECT\b/;
const I9_CRY = 'playmoncry SPECIES_RAYQUAZA, CRY_MODE_ENCOUNTER';

const I10_FILE = 'data/maps/LittlerootTown/scripts.inc';
const I10_TEXT = 'LittlerootTown_Text_MomFoldThisSheet';
const I10_TALK = 'LittlerootTown_EventScript_MomLaundry';
const I10_GATE = 'LittlerootTown_EventScript_TrySetupLaundry';
const I10_SAGA_WORDS = /rain|sky|storm|RAYQUAZA|GROUDON|KYOGRE|HO-OH|legend|ink|champion/i;
const I10_FORBID = /^(setweather|playfanfare|giveitem)\b/;
const I10_OUTCOMES = ['FLAG_CAUGHT_RAYQUAZA_GUARDIAN', 'FLAG_DEFEATED_RAYQUAZA_GUARDIAN'];

const ROM_DIRS = ['data', 'src', 'include'];
const ROM_EXT = /\.(inc|s|c|h)$/;

// --- helpers ---------------------------------------------------------------------------

const code = (raw) => raw.replace(/@.*$/, '').replace(/\/\/.*$/, '').trim();

// Lines of the block starting at `label` (label line excluded), up to the next label.
function labelBlock(text, label) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => new RegExp(`^${label}::?\\s*$`).test(code(l)));
  if (start < 0) return null;
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^[A-Za-z_]\w*::?\s*$/.test(code(lines[i]))) break;
    out.push({ text: lines[i], line: i + 1 });
  }
  return out;
}

// Concatenated .string payload of a text label (null if the label is missing).
function textOf(text, label) {
  const block = labelBlock(text, label);
  if (!block) return null;
  return block.map((l) => (l.text.match(/\.string\s+"(.*)"/) || [])[1] || '').join('').replace(/\\[nlp]/g, ' ').replace(/\$$/, '');
}

// Every text label (a label whose block is .string lines) -> payload.
function textLabels(text) {
  const out = new Map();
  for (const m of text.matchAll(/^([A-Za-z_]\w*)::?\s*$/gm)) {
    const t = textOf(text, m[1]);
    if (t) out.set(m[1], t);
  }
  return out;
}

// Label enclosing a 1-based line of `text`.
function enclosingLabel(text, lineNo) {
  const lines = text.split('\n');
  for (let i = lineNo - 1; i >= 0; i--) {
    const m = code(lines[i]).match(/^([A-Za-z_]\w*)::?\s*$/);
    if (m) return m[1];
  }
  return null;
}

// inputs: { files: { relpath: text } } (ROM sources under data/, src/, include/)
// -> { fails: ["FAIL In ..."], oks: ["In OK ..."] }
function check(inputs) {
  const files = inputs.files;
  const fails = [];
  const oks = [];
  const fail = (id, msg) => fails.push(`FAIL ${id} ${msg}`);
  const scriptFiles = Object.keys(files).filter((f) => /^data\/(maps\/[^/]+\/scripts\.inc|scripts\/[^/]+\.inc|event_scripts\.s)$/.test(f));

  // I1
  {
    const n = fails.length;
    const block = files[I1_FILE] !== undefined ? labelBlock(files[I1_FILE], I1_LABEL) : null;
    if (!block) fail('I1', `${I1_LABEL} not found in ${I1_FILE}`);
    else {
      if (!block.some((l) => code(l.text) === I1_LINE)) fail('I1', `${I1_LABEL} no longer has "${I1_LINE}" (on re-entry she faces DOWN, toward the stairhead path; that is intent)`);
      for (const l of block) if (/faceplayer|MOVEMENT_TYPE_FACE_UP/.test(code(l.text))) fail('I1', `${I1_FILE}:${l.line} "${code(l.text)}": the challenger must not face the player on re-entry`);
    }
    if (fails.length === n) oks.push(`I1 OK: ${I1_LABEL} keeps MOVEMENT_TYPE_FACE_DOWN`);
  }

  // I2
  {
    const n = fails.length;
    const text = files[I2_FILE];
    const block = text !== undefined ? labelBlock(text, I2_SCRIPT) : null;
    if (!block) fail('I2', `${I2_SCRIPT} not found in ${I2_FILE}`);
    else if (!block.some((l) => /^(msgbox|message)\b/.test(code(l.text)) && code(l.text).includes(I2_TEXT))) fail('I2', `${I2_SCRIPT} no longer shows ${I2_TEXT}`);
    const labels = text !== undefined ? textLabels(text) : new Map();
    if (!/\btwo\b/i.test(labels.get(I2_TEXT) || '')) fail('I2', `${I2_TEXT} no longer says "two"`);
    for (const [label, t] of labels) if (label !== I2_TEXT && !I2_ALLOW[label] && /\btwo\b/i.test(t)) fail('I2', `${label} says "two" too: "two" is never explained, by anyone (${I2_FILE})`);
    for (const label of Object.keys(I2_ALLOW)) if (!/\btwo\b/i.test(labels.get(label) || '')) fail('I2', `stale I2_ALLOW entry ${label}`);
    if (fails.length === n) oks.push(`I2 OK: "two" appears only in ${I2_TEXT}`);
  }

  // I3
  {
    const n = fails.length;
    let obj = null;
    try {
      obj = (JSON.parse(files[I3_MAP] || '{}').object_events || []).map((o, i) => ({ ...o, index: i + 1 })).find((o) => o.graphics_id === I3_GFX);
    } catch (e) {
      fail('I3', `${I3_MAP} unparseable: ${e.message}`);
    }
    if (!obj && fails.length === n) fail('I3', `no ${I3_GFX} object in ${I3_MAP}: the lantern is never put out`);
    if (obj) {
      const ids = [obj.local_id, String(obj.index)].filter(Boolean);
      const removeRe = new RegExp(`^removeobject\\s+(${ids.join('|')})\\s*$`);
      for (const f of scriptFiles) {
        files[f].split('\n').forEach((raw, i) => {
          const c = code(raw);
          // A bare index only names this object on its own map.
          const m = c.match(removeRe);
          if (m && (m[1] === obj.local_id || f === I3_SCRIPTS)) fail('I3', `${f}:${i + 1} "${c}": the lantern is never put out`);
        });
      }
      const used = new Set();
      if (obj.flag && obj.flag !== '0') {
        const setRe = new RegExp(`^setflag\\s+${obj.flag}\\s*$`);
        (files[I3_SCRIPTS] || '').split('\n').forEach((raw, i) => {
          if (!setRe.test(code(raw))) return;
          const label = enclosingLabel(files[I3_SCRIPTS], i + 1);
          if (I3_HIDE_ALLOW[label]) used.add(label);
          else fail('I3', `${I3_SCRIPTS}:${i + 1} setflag ${obj.flag} in ${label} hides the lantern (allowed only in: ${Object.keys(I3_HIDE_ALLOW).join(', ')})`);
        });
      }
      for (const label of Object.keys(I3_HIDE_ALLOW)) if (!used.has(label)) fail('I3', `stale I3_HIDE_ALLOW entry ${label}: no setflag of the lantern's hide flag there`);
      if (fails.length === n) oks.push(`I3 OK: ${obj.local_id || `object ${obj.index}`} (${obj.flag}) never removed; hidden only before the theft`);
    }
  }

  // I4
  {
    const n = fails.length;
    const text = files[I4_FILE] || '';
    const label = [...textLabels(text)].find(([, t]) => t.includes(I4_STRING));
    if (!label) fail('I4', `no text label in ${I4_FILE} says "${I4_STRING}"`);
    else if (!new RegExp(`^\\s*(msgbox|message)\\s+${label[0]}\\b`, 'm').test(text.split('\n').map(code).join('\n'))) fail('I4', `${label[0]} ("${I4_STRING}") is no longer shown by any msgbox/message`);
    for (const [f, t] of Object.entries(files)) {
      t.split('\n').forEach((raw, i) => {
        const c = code(raw);
        if (new RegExp(`^clearflag\\s+${I4_FLAG}\\b|FlagClear\\(\\s*${I4_FLAG}\\s*\\)`).test(c)) fail('I4', `${f}:${i + 1} "${c}": the cost is never undone (no fetch-quest)`);
      });
    }
    if (fails.length === n) oks.push(`I4 OK: ${label[0]} shown, ${I4_FLAG} never cleared`);
  }

  // I5
  {
    const n = fails.length;
    const readers = Object.keys(files).filter((f) => files[f].includes(I5_FLAG)).sort();
    for (const f of readers) if (!I5_READERS[f]) fail('I5', `new reader of the page-3 doubt flag: ${f} (D1: could this answer the '…?')`);
    for (const f of Object.keys(I5_READERS)) if (!readers.includes(f)) fail('I5', `stale I5_READERS entry ${f}: it no longer names ${I5_FLAG}`);
    if (fails.length === n) oks.push(`I5 OK: ${readers.length} files name ${I5_FLAG}, all listed`);
  }

  // I6
  {
    const n = fails.length;
    let cfg = null;
    try {
      cfg = JSON.parse(files[I6_CONFIG] || 'null');
    } catch (e) {
      fail('I6', `${I6_CONFIG} unparseable: ${e.message}`);
    }
    if (!cfg && fails.length === n) fail('I6', `${I6_CONFIG} missing`);
    if (cfg) {
      if (cfg.name !== 'DAX') fail('I6', `${I6_CONFIG} "name" is ${JSON.stringify(cfg.name)}, not "DAX"`);
      if (cfg.pic !== I6_PIC) fail('I6', `${I6_CONFIG} "pic" is ${JSON.stringify(cfg.pic)}, not "${I6_PIC}" (the Mauville portrait under a self-given title is intent)`);
    }
    const row = (files[I6_PARTIES] || '').split('\n').map(code).find((l) => /^\[SCENE_TRAINER_DAX\]\s*=/.test(l));
    if (!row) fail('I6', `no [SCENE_TRAINER_DAX] row in ${I6_PARTIES}`);
    else if (!new RegExp(`\\.trainerPic\\s*=\\s*${I6_PIC}\\b`).test(row)) fail('I6', `[SCENE_TRAINER_DAX] row in ${I6_PARTIES} no longer has .trainerPic = ${I6_PIC}`);
    const lines = (files[I6_TRAINERS] || '').split('\n');
    const at = lines.findIndex((l) => /^\s*\[TRAINER_SCENE\]\s*=/.test(l));
    const cls = at < 0 ? null : lines.slice(at, at + 12).map(code).map((l) => l.match(/^\.trainerClass\s*=\s*(\w+)/)).find(Boolean);
    if (!cls) fail('I6', `no [TRAINER_SCENE] .trainerClass in ${I6_TRAINERS}`);
    else if (cls[1] !== I6_CLASS) fail('I6', `TRAINER_SCENE's class is ${cls[1]}, not ${I6_CLASS} (DAX's title is his own boast)`);
    const script = (files[I6_SCRIPTS] || '').split('\n').map(code);
    for (const d of I6_DEFEAT) if (!script.includes(d)) fail('I6', `${I6_SCRIPTS} lost the defeat line ${d}`);
    if (fails.length === n) oks.push(`I6 OK: DAX keeps ${I6_PIC} under ${I6_CLASS} and his defeat line`);
  }

  // I7
  {
    const n = fails.length;
    const script = (files[I7_SCRIPTS] || '').split('\n').map(code);
    const at = script.indexOf(I7_FALLBACK[0]);
    if (at < 0 || script[at + 1] !== I7_FALLBACK[1]) fail('I7', `${I7_SCRIPTS} lost the raft elder's fallback ${I7_FALLBACK.join(' ')}`);
    const src = (files[I7_SPECIAL] || '').split('\n').map(code).join('\n');
    for (const [table, entry] of Object.entries(I7_TABLES)) {
      const m = src.match(new RegExp(`\\b${table}\\[\\]\\s*=\\s*\\{([^}]*)\\}`));
      if (!m) fail('I7', `no ${table}[] table in ${I7_SPECIAL}`);
      else if (!m[1].split(',').map((x) => x.trim()).includes(entry)) fail('I7', `${table} in ${I7_SPECIAL} lost ${entry}: the raft elder would picture page 3 (D1)`);
    }
    if (fails.length === n) oks.push(`I7 OK: raft elder fallback verbatim; ${Object.values(I7_TABLES).join(' and ')} stay unpictured`);
  }

  // I8
  {
    const n = fails.length;
    const shows = [];
    for (const [f, t] of Object.entries(files)) {
      t.split('\n').forEach((raw, i) => {
        const c = code(raw);
        if (new RegExp(`^clearflag\\s+${I8_FLAG}\\b|FlagClear\\(\\s*${I8_FLAG}\\s*\\)`).test(c)) fail('I8', `${f}:${i + 1} "${c}": the blackout ends once and never re-arms`);
        if (new RegExp(`^(msgbox|message)\\s+${I8_TEXT}\\b`).test(c)) shows.push(`${f}:${i + 1}`);
      });
    }
    if (textOf(files[I8_SCRIPTS] || '', I8_TEXT) === null) fail('I8', `${I8_TEXT} not found in ${I8_SCRIPTS}`);
    if (shows.length !== 1) fail('I8', `${I8_TEXT} is shown by ${shows.length} msgbox/message lines (${shows.join(', ') || 'none'}), expected exactly 1: the laugh plays once`);
    if (fails.length === n) oks.push(`I8 OK: ${I8_FLAG} never cleared; ${I8_TEXT} shown once (${shows[0]})`);
  }

  // I9
  {
    const n = fails.length;
    for (const label of I9_LABELS) {
      const block = files[I9_FILE] !== undefined ? labelBlock(files[I9_FILE], label) : null;
      if (!block) {
        fail('I9', `${label} not found in ${I9_FILE}`);
        continue;
      }
      for (const l of block) if (I9_FORBID.test(code(l.text))) fail('I9', `${I9_FILE}:${l.line} "${code(l.text)}" in ${label}: the sky wakes in silence (no box, storm, shake or sparkle)`);
      if (label === I9_LABELS[0] && !block.some((l) => code(l.text) === I9_CRY)) fail('I9', `${label} lost "${I9_CRY}" (the cry is the only voice the summit has)`);
    }
    if (fails.length === n) oks.push(`I9 OK: ${I9_LABELS[0]} and its outcomes are silent but for the cry`);
  }

  // I10
  {
    const n = fails.length;
    const text = files[I10_FILE] || '';
    const words = textOf(text, I10_TEXT);
    if (words === null) fail('I10', `${I10_TEXT} not found in ${I10_FILE}`);
    else {
      const m = words.match(I10_SAGA_WORDS);
      if (m) fail('I10', `${I10_TEXT} says "${m[0]}": home never mentions the saga ("${words}")`);
    }
    const talk = labelBlock(text, I10_TALK);
    if (!talk) fail('I10', `${I10_TALK} not found in ${I10_FILE}`);
    else {
      const boxes = talk.filter((l) => /^(msgbox|message)\b/.test(code(l.text)));
      if (boxes.length !== 1) fail('I10', `${I10_TALK} shows ${boxes.length} msgbox/message lines, expected exactly 1 (one plain box)`);
      for (const l of talk) if (I10_FORBID.test(code(l.text))) fail('I10', `${I10_FILE}:${l.line} "${code(l.text)}" in ${I10_TALK}: the heal stays silent (no weather, fanfare or gift)`);
    }
    const gate = labelBlock(text, I10_GATE);
    if (!gate) fail('I10', `${I10_GATE} not found in ${I10_FILE}`);
    else for (const flag of I10_OUTCOMES) if (!gate.some((l) => new RegExp(`\\b${flag}\\b`).test(code(l.text)))) fail('I10', `${I10_GATE} no longer reads ${flag}: a caught or a beaten sky both bring Mom out`);
    if (fails.length === n) oks.push(`I10 OK: ${I10_TALK} shows one saga-free box; ${I10_GATE} reads both Rayquaza outcomes`);
  }

  return { fails, oks };
}

function walk(dir, out) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(rel, out);
    else if (ROM_EXT.test(e.name) || rel === I3_MAP) out[rel] = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  }
  return out;
}

function readInputs() {
  const files = {};
  for (const d of ROM_DIRS) walk(d, files);
  files[I3_MAP] = fs.readFileSync(path.join(ROOT, I3_MAP), 'utf8');
  files[I6_CONFIG] = fs.readFileSync(path.join(ROOT, I6_CONFIG), 'utf8');
  return { files };
}

// Each plant mutates a copy of the real inputs and must fail with exactly its own rule id.
function selftest() {
  const real = readInputs();
  const edit = (file, from, to) => (files) => {
    if (!files[file].includes(from)) throw new Error(`selftest plant: "${from}" not in ${file}`);
    files[file] = files[file].replace(from, to);
  };
  const plants = [
    { id: 'I1', name: 'challenger faces UP on re-entry', apply: edit(I1_FILE, I1_LINE, 'setobjectmovementtype LOCALID_VICTORY_ROAD_CHALLENGER, MOVEMENT_TYPE_FACE_UP') },
    { id: 'I1', name: 'faceplayer added to the re-entry label', apply: edit(I1_FILE, `${I1_LINE}\n`, `${I1_LINE}\n\tfaceplayer\n`) },
    { id: 'I2', name: 'a second text explains the two', apply: edit(I2_FILE, `${I2_TEXT}:\n`, `MossdeepCity_StevensHouse_Text_Planted:\n\t.string "Two rocks, because of you.$"\n\n${I2_TEXT}:\n`) },
    { id: 'I3', name: 'the lantern is removed', apply: edit(I3_SCRIPTS, '\tlockall\n\tmsgbox MtPyre_Summit_Text_StillWarmLantern', '\tlockall\n\tremoveobject LOCALID_MT_PYRE_SUMMIT_LANTERN\n\tmsgbox MtPyre_Summit_Text_StillWarmLantern') },
    { id: 'I3', name: 'the lantern hidden after the theft', apply: edit(I3_SCRIPTS, '\tclearflag FLAG_TEMP_1\n', '\tsetflag FLAG_TEMP_1\n') },
    { id: 'I4', name: 'the gift flag is cleared', apply: edit('data/maps/FortreeCity/scripts.inc', `\tgoto_if_set ${I4_FLAG}`, `\tclearflag ${I4_FLAG}\n\tgoto_if_set ${I4_FLAG}`) },
    { id: 'I5', name: 'a new NPC reads the doubt flag', apply: (files) => { files['data/maps/Planted/scripts.inc'] = `Planted_EventScript_Answer::\n\tgoto_if_set ${I5_FLAG}, Planted_EventScript_Explain\n\tend\n`; } },
    { id: 'I6', name: "DAX's row gets a Cooltrainer portrait", apply: edit(I6_PARTIES, `.trainerName = sSceneName_Dax, .trainerPic = ${I6_PIC}`, '.trainerName = sSceneName_Dax, .trainerPic = TRAINER_PIC_COOLTRAINER_M') },
    { id: 'I6', name: "DAX's config gets a Cooltrainer portrait", apply: edit(I6_CONFIG, `"pic": "${I6_PIC}"`, '"pic": "TRAINER_PIC_COOLTRAINER_M"') },
    { id: 'I7', name: 'GLIGAR_HOENN dropped from the unpictured species', apply: edit(I7_SPECIAL, '{ SPECIES_GLIGAR_HOENN, SPECIES_GLISCOR_HOENN }', '{ SPECIES_GLISCOR_HOENN }') },
    { id: 'I8', name: 'the blackout re-arms after it ended', apply: edit(I8_SCRIPTS, '\tsetflag FLAG_MAUVILLE_BLACKOUT_ENDED\n', '\tsetflag FLAG_MAUVILLE_BLACKOUT_ENDED\n\tclearflag FLAG_MAUVILLE_BLACKOUT_ENDED\n') },
    { id: 'I8', name: 'the laugh is shown twice', apply: edit(I8_SCRIPTS, '\tclosemessage\n\tfadeinbgm 1\n', `\tclosemessage\n\tmsgbox ${I8_TEXT}, MSGBOX_DEFAULT\n\tfadeinbgm 1\n`) },
    { id: 'I7', name: 'the raft elder fallback reworded', apply: edit(I7_SCRIPTS, '"I can\'t picture that one.\\n"', '"I can\'t quite picture that one.\\n"') },
    { id: 'I9', name: 'a storm returns to the summit', apply: edit(I9_FILE, '\tfadeoutbgm 1\n\tdelay 90\n', '\tfadeoutbgm 1\n\tsetweather WEATHER_RAIN_THUNDERSTORM\n\tdoweather\n\tdelay 90\n') },
    { id: 'I9', name: 'a narration box after the defeat', apply: edit(I9_FILE, '\tfadescreenswapbuffers FADE_FROM_BLACK\n\treleaseall\n', '\tfadescreenswapbuffers FADE_FROM_BLACK\n\tmsgbox SkyPillar_Top_Text_RayquazaFlewOff, MSGBOX_DEFAULT\n\treleaseall\n') },
    { id: 'I10', name: 'rain in the laundry line', apply: edit(I10_FILE, '"Help me fold this sheet?$"', '"Help me fold this sheet before the rain?$"') },
    { id: 'I10', name: 'a second box in the laundry talk', apply: edit(I10_FILE, `\tmsgbox ${I10_TEXT}, MSGBOX_DEFAULT\n`, `\tmsgbox ${I10_TEXT}, MSGBOX_DEFAULT\n\tmsgbox ${I10_TEXT}, MSGBOX_DEFAULT\n`) },
    { id: 'I10', name: 'a jingle on the laundry heal', apply: edit(I10_FILE, '\tspecial HealPlayerParty\n\tincrementgamestat GAME_STAT_RESTED_AT_HOME\n\trelease\n', '\tspecial HealPlayerParty\n\tplayfanfare MUS_HEAL\n\tincrementgamestat GAME_STAT_RESTED_AT_HOME\n\trelease\n') },
    { id: 'I10', name: 'the laundry gate reads only the catch', apply: edit(I10_FILE, '\tgoto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, LittlerootTown_EventScript_SetupLaundry\n', '') },
    { id: 'I9', name: 'the cry is cut', apply: edit(I9_FILE, `\t${I9_CRY}\n\twaitmoncry\n\tdelay 30\n`, '\twaitmoncry\n\tdelay 30\n') },
  ];
  // A plant passes when it adds at least one failure and every added failure has its own id
  // (diffed against the real tree, so a real failure doesn't mask or break the selftest).
  let bad = 0;
  const base = new Set(check(real).fails);
  const missing = [];
  for (const p of plants) {
    const files = { ...real.files };
    try {
      p.apply(files);
    } catch (e) {
      missing.push(`${p.name}: ${e.message}`);
      continue;
    }
    const added = check({ files }).fails.filter((x) => !base.has(x));
    const ids = [...new Set(added.map((x) => x.split(' ')[1]))];
    if (!(added.length >= 1 && ids.length === 1 && ids[0] === p.id)) {
      bad++;
      console.error(`check_intent selftest FAILED: ${p.name} (expected only ${p.id}); added ${JSON.stringify(added)}`);
    }
  }
  if (missing.length) {
    // The anchors are the invariant lines themselves: with the real tree failing, the real run says why.
    if (base.size) console.log(`check_intent selftest: ${missing.length} plant(s) skipped, the real tree already fails (see the next run): ${missing.join('; ')}`);
    else {
      bad++;
      console.error(`check_intent selftest: plant anchor(s) missing while the real tree passes; update the plants: ${missing.join('; ')}`);
    }
  }
  if (bad) process.exit(1);
  console.log(`check_intent selftest OK (${plants.length} plants, I1-I10 each fail with their own id)`);
}

function main() {
  if (process.argv.includes('--selftest')) {
    selftest();
    return;
  }
  const { fails, oks } = check(readInputs());
  for (const o of oks) console.log(o);
  if (fails.length) {
    for (const f of fails) console.error(f);
    console.error(`check_intent: ${fails.length} intent invariant failure(s). These oddities are deliberate (memory/strategy-notes.md "Intent invariants"); change the prose there first if the intent changed.`);
    process.exit(1);
  }
  console.log('I1-I10: 10 invariants OK');
}

if (require.main === module) main();

module.exports = { check };
