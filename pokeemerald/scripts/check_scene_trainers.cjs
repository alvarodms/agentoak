#!/usr/bin/env node
'use strict';

// Scene-trainer guard (C409).
//
// TRAINER_SCENE (slot 634) is one trainer ID shared by every one-off scripted fight.
// GetTrainerPartyFields (src/battle_main.c) gives it the party gSceneTrainerParties
// [VAR_SCENE_TRAINER] (src/data/scene_trainer_parties.h, rows SCENE_TRAINER_* in
// include/constants/scene_trainers.h); a var >= SCENE_TRAINER_COUNT falls back to the
// slot's own trainers.h party. A scene fight is safe only when the script sets the var
// right before the battle and the shared trainer flag never stands for "beaten".
//
// Fails (exit 1) when:
//   1. a SCENE_TRAINER_* index (not COUNT) has no `setvar VAR_SCENE_TRAINER, SCENE_TRAINER_<X>` in data/;
//   2. a trainerbattle* on TRAINER_SCENE lacks, earlier in the same label, a
//      `cleartrainerflag TRAINER_SCENE` and a `setvar VAR_SCENE_TRAINER, SCENE_TRAINER_*`;
//   3. a call* / goto* / special / specialvar / waitstate sits between that setvar and the
//      trainerbattle (other code could change the var or run another battle first);
//   4. goto_if_defeated / call_if_defeated / goto_if_not_defeated / call_if_not_defeated /
//      checktrainerflag names TRAINER_SCENE (defeat lives in each scene's own event flag);
//   5. a map.json object with trainer_type != TRAINER_TYPE_NONE or sight > 0 uses a script
//      that battles TRAINER_SCENE (CheckTrainer reads the shared trainer flag: no sighting);
//   6. VAR_SCENE_TRAINER is set to SCENE_TRAINER_COUNT (the fallback) outside FIXTURE_LABELS,
//      or to anything that is not a SCENE_TRAINER_* name;
//   7. the rows in gSceneTrainerParties are not exactly one per SCENE_TRAINER_* index;
//   8. src/ reads gTrainers[...].party / .partySize / .partyFlags (or ->party* through a
//      gTrainers pointer) outside GetTrainerPartyFields and ALLOWLIST;
//   9. (C413) src/ reads gTrainers[...].trainerName / .trainerPic outside
//      GetTrainerIdentityFields and IDENTITY_ALLOWLIST. A scene row may override the name
//      + pic a battle shows, so every battle-time display read must go through the accessor.
//      Class reads (.trainerClass) are out of scope: no row overrides the class. Only direct
//      gTrainers[...] reads are matched; the two pointer reads (pokenav_match_call_list.c,
//      pokenav_match_call_data.c) are Match Call paths never handed TRAINER_SCENE.
//  10. (C431) a waitstate is the next command after dowildbattle. ScrCmd_dowildbattle (src/scrcmd.c)
//      already calls ScriptContext_Stop and the return to the field re-enables the script once;
//      a waitstate after it stops the script again with nothing to wake it, so the player
//      freezes after the battle (Route126 Fog Beneath LAPRAS, Pacifidlog elder CORSOLA, C431).
//
// Usage: node scripts/check_scene_trainers.cjs [--selftest]
//        (run by `make check_scene_trainers`, part of `make check_all`)

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CONSTANTS_REL = 'include/constants/scene_trainers.h';
const SCENE_PARTIES_REL = 'src/data/scene_trainer_parties.h';
const SCENE_ID = 'TRAINER_SCENE';
const SCENE_VAR = 'VAR_SCENE_TRAINER';
const ACCESSOR = 'src/battle_main.c:GetTrainerPartyFields';
const IDENTITY_ACCESSOR = 'src/battle_main.c:GetTrainerIdentityFields';

// Labels allowed to set the out-of-range fallback row (playtest scene-trainer-fallback).
const FIXTURE_LABELS = ['NavelRock_Down01_EventScript_SceneFixtureFallback'];

// "file:function" -> why it may read gTrainers party fields directly (grep C409).
const ALLOWLIST = {
  'src/match_call.c:PopulateSpeciesFromTrainerParty':
    'Match Call chat about a registered rematch trainer (sMatchCallTrainers); TRAINER_SCENE is not in gRematchTable and is never registered',
};

// "file:function" -> why it may read gTrainers[...].trainerName / .trainerPic directly (C413).
const IDENTITY_ALLOWLIST = {
  'src/battle_main.c:CreateNPCTrainerParty':
    'the nature hash reads the SLOT name on purpose, so a row rename never re-rolls natures (claims.json scene-identity-hash-reads-slot-name)',
  'src/pokemon.c:GetBattleBGM':
    'Wally compare, only reached for TRAINER_CLASS_RIVAL; the slot name on purpose',
  'src/match_call.c:PopulateTrainerName':
    'Match Call: a registered rematch trainer, never TRAINER_SCENE',
  'src/pokenav_match_call_list.c:GetMatchCallTrainerPic':
    'Pokenav Match Call list: a registered trainer, never TRAINER_SCENE',
  'src/pokemon.c:GetTrainerNameFromId':
    'buffertrainername (scrcmd.c); never handed TRAINER_SCENE',
  'src/pokemon.c:GetTrainerPartnerName':
    'multi-battle partner name, fixed id TRAINER_STEVEN',
  'src/battle_tower.c:GetFrontierTrainerName':
    'Steven partner name, fixed id TRAINER_STEVEN',
  'src/battle_tower.c:FillPartnerParty':
    'Steven partner OT name, fixed id TRAINER_STEVEN',
  'src/battle_dome.c:GetDomeBrainTrainerPicId':
    'Dome brain pic, fixed id TRAINER_TUCKER',
  'src/battle_dome.c:CopyDomeBrainTrainerName':
    'Dome brain name, fixed id TRAINER_TUCKER',
};

const SET_BEFORE_BATTLE_FORBIDDEN = (cmd) => /^(call|goto)/.test(cmd) || cmd === 'special' || cmd === 'specialvar' || cmd === 'waitstate';
const DEFEAT_CHECKS = new Set(['goto_if_defeated', 'call_if_defeated', 'goto_if_not_defeated', 'call_if_not_defeated', 'checktrainerflag']);
const PARTY_READ_RE = /\bgTrainers\s*\[[^\]]*\]\s*\.\s*(party|partySize|partyFlags)\b/;
const IDENTITY_READ_RE = /\bgTrainers\s*\[[^\]]*\]\s*\.\s*(trainerName|trainerPic)\b/;
const PTR_READ_RE = /->\s*(party|partySize|partyFlags)\b/;
const PTR_TAKE_RE = /&\s*gTrainers\s*\[|\bgTrainers\s*\+/;

// constants text -> { names: [X...] (without COUNT), count }
function parseConstants(text) {
  const names = [];
  let count = null;
  for (const m of text.matchAll(/^#define SCENE_TRAINER_(\w+)\s+(\d+)/gm)) {
    if (m[1] === 'COUNT') count = Number(m[2]);
    else names.push(m[1]);
  }
  return { names, count };
}

// scene_trainer_parties.h text -> [X...] row designators inside gSceneTrainerParties
function parseRows(text) {
  const decl = text.indexOf('const struct TrainerPartyFields gSceneTrainerParties[');
  if (decl === -1) return null;
  const start = text.indexOf('{', decl);
  if (start === -1) return null;
  const end = text.indexOf('\n};', start);
  const body = text.slice(start, end === -1 ? undefined : end);
  return [...body.matchAll(/\[SCENE_TRAINER_(\w+)\]\s*=/g)].map((m) => m[1]);
}

// script text -> [{ label, cmds: [{ cmd, args, line }] }] (a label runs to the next label)
function parseLabels(text) {
  const labels = [];
  let cur = { label: '(top)', cmds: [] };
  labels.push(cur);
  text.split('\n').forEach((raw, i) => {
    let code = raw.replace(/@.*$/, '').trim();
    const lm = code.match(/^([A-Za-z_]\w*)::?(.*)$/);
    if (lm) {
      cur = { label: lm[1], cmds: [] };
      labels.push(cur);
      code = lm[2].trim();
    }
    const cm = code.match(/^([.\w]+)\s*(.*)$/);
    if (cm) cur.cmds.push({ cmd: cm[1], args: cm[2].split(',').map((a) => a.trim()).filter(Boolean), line: i + 1 });
  });
  return labels;
}

const battlesScene = (c) => c.cmd.startsWith('trainerbattle') && c.args.includes(SCENE_ID);
const isSceneSetvar = (c) => c.cmd === 'setvar' && c.args[0] === SCENE_VAR;

// C text -> [{ fn, line, text }] for every line, fn = enclosing function name
function cFunctionLines(text) {
  const out = [];
  let fn = '(file scope)';
  let prev = '';
  for (const [i, line] of text.split('\n').entries()) {
    if (line === '{') {
      const m = prev.match(/(\w+)\s*\(/);
      if (m) fn = m[1];
    }
    out.push({ fn, line: i + 1, text: line });
    if (line === '}') fn = '(file scope)';
    if (line.trim()) prev = line;
  }
  return out;
}

// inputs: { constantsText, sceneText, scripts: [{file, text}], maps: [{file, json}], sources: [{file, text}] }
function check(inputs) {
  const errors = [];
  const { names, count } = parseConstants(inputs.constantsText);
  if (count === null) errors.push(`(7) ${CONSTANTS_REL}: no #define SCENE_TRAINER_COUNT`);

  // (7) rows
  const rows = parseRows(inputs.sceneText);
  if (!rows) errors.push(`(7) ${SCENE_PARTIES_REL}: no gSceneTrainerParties table`);
  else {
    if (count !== null && rows.length !== count) errors.push(`(7) ${SCENE_PARTIES_REL}: ${rows.length} rows, SCENE_TRAINER_COUNT is ${count}`);
    for (const n of names) if (!rows.includes(n)) errors.push(`(7) SCENE_TRAINER_${n} has no row in gSceneTrainerParties`);
    for (const r of rows) if (!names.includes(r)) errors.push(`(7) row [SCENE_TRAINER_${r}] has no #define in ${CONSTANTS_REL}`);
  }

  const setNames = new Set();
  const sceneLabels = new Set();
  for (const { file, text } of inputs.scripts) {
    for (const { label, cmds } of parseLabels(text)) {
      const where = (c) => `${label} (${file}:${c.line})`;
      for (const [i, c] of cmds.entries()) {
        if (isSceneSetvar(c)) {
          const v = c.args[1] || '';
          const m = v.match(/^SCENE_TRAINER_(\w+)$/);
          if (!m) errors.push(`(6) setvar ${SCENE_VAR}, ${v} is not a SCENE_TRAINER_* row: ${where(c)}`);
          else if (m[1] === 'COUNT') {
            if (!FIXTURE_LABELS.includes(label)) errors.push(`(6) setvar ${SCENE_VAR}, SCENE_TRAINER_COUNT (fallback) outside FIXTURE_LABELS: ${where(c)}`);
          } else setNames.add(m[1]);
        }
        if (DEFEAT_CHECKS.has(c.cmd) && c.args.includes(SCENE_ID)) {
          errors.push(`(4) ${c.cmd} ${SCENE_ID}: the shared flag never means beaten; use the scene's own event flag: ${where(c)}`);
        }
        if (c.cmd === 'dowildbattle' && cmds[i + 1] && cmds[i + 1].cmd === 'waitstate') {
          errors.push(`(10) waitstate right after dowildbattle: dowildbattle already stops the script until the battle returns, and the waitstate then waits forever (frozen player): ${label} (${file}:${cmds[i + 1].line})`);
        }
        if (!battlesScene(c)) continue;
        sceneLabels.add(label);
        const before = cmds.slice(0, i);
        const clearIdx = before.findIndex((b) => b.cmd === 'cleartrainerflag' && b.args.includes(SCENE_ID));
        let setIdx = -1;
        before.forEach((b, j) => { if (isSceneSetvar(b)) setIdx = j; });
        if (clearIdx === -1) errors.push(`(2) ${c.cmd} ${SCENE_ID} without an earlier cleartrainerflag ${SCENE_ID} in the label: ${where(c)}`);
        if (setIdx === -1) {
          errors.push(`(2) ${c.cmd} ${SCENE_ID} without an earlier setvar ${SCENE_VAR}, SCENE_TRAINER_* in the label: ${where(c)}`);
          continue;
        }
        for (const b of before.slice(setIdx + 1)) {
          if (SET_BEFORE_BATTLE_FORBIDDEN(b.cmd)) errors.push(`(3) ${b.cmd} between setvar ${SCENE_VAR} and ${c.cmd} ${SCENE_ID}: ${label} (${file}:${b.line})`);
        }
      }
    }
  }
  // (1)
  for (const n of names) if (!setNames.has(n)) errors.push(`(1) SCENE_TRAINER_${n} is never set: no setvar ${SCENE_VAR}, SCENE_TRAINER_${n} in data/`);

  // (5)
  for (const { file, json } of inputs.maps) {
    for (const o of json.object_events || []) {
      const sight = Number(o.trainer_sight_or_berry_tree_id) || 0;
      const trainerType = o.trainer_type || 'TRAINER_TYPE_NONE';
      if ((trainerType !== 'TRAINER_TYPE_NONE' && trainerType !== '0') || sight > 0) {
        if (sceneLabels.has(o.script)) errors.push(`(5) ${file} object at ${o.x},${o.y} is a sighted trainer (${trainerType}, sight ${sight}) but ${o.script} battles ${SCENE_ID}`);
      }
    }
  }

  // (8)
  for (const { file, text } of inputs.sources) {
    const lines = cFunctionLines(text);
    const ptrFns = new Set(lines.filter((l) => PTR_TAKE_RE.test(l.text)).map((l) => l.fn));
    for (const l of lines) {
      const direct = PARTY_READ_RE.test(l.text);
      const viaPtr = ptrFns.has(l.fn) && PTR_READ_RE.test(l.text);
      if (!direct && !viaPtr) continue;
      const key = `${file}:${l.fn}`;
      if (key === ACCESSOR || ALLOWLIST[key]) continue;
      errors.push(`(8) ${file}:${l.line} ${l.fn} reads a gTrainers party field directly; use GetTrainerPartyFields (or add an ALLOWLIST reason): ${l.text.trim()}`);
    }
  }

  // (9)
  for (const { file, text } of inputs.sources) {
    for (const l of cFunctionLines(text)) {
      if (!IDENTITY_READ_RE.test(l.text)) continue;
      const key = `${file}:${l.fn}`;
      if (key === IDENTITY_ACCESSOR || IDENTITY_ALLOWLIST[key]) continue;
      errors.push(`(9) ${file}:${l.line} ${l.fn} reads a gTrainers name/pic directly; use GetTrainerIdentityFields (or add an IDENTITY_ALLOWLIST reason): ${l.text.trim()}`);
    }
  }
  return errors;
}

function walk(dir, exts, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

function loadTree() {
  const rel = (p) => path.relative(ROOT, p);
  const read = (p) => fs.readFileSync(p, 'utf8');
  return {
    constantsText: read(path.join(ROOT, CONSTANTS_REL)),
    sceneText: read(path.join(ROOT, SCENE_PARTIES_REL)),
    scripts: walk(path.join(ROOT, 'data'), ['.inc', '.s'], []).map((p) => ({ file: rel(p), text: read(p) })),
    maps: walk(path.join(ROOT, 'data/maps'), ['map.json'], []).map((p) => ({ file: rel(p), json: JSON.parse(read(p)) })),
    sources: walk(path.join(ROOT, 'src'), ['.c', '.h'], []).map((p) => ({ file: rel(p), text: read(p) })),
  };
}

function selftest() {
  const fail = (msg) => {
    console.error(`check_scene_trainers: selftest FAILED: ${msg}`);
    process.exit(1);
  };
  const constantsText = '#define SCENE_TRAINER_ONE 0\n#define SCENE_TRAINER_TWO 1\n#define SCENE_TRAINER_COUNT 2\n';
  const sceneText = [
    'const struct TrainerPartyFields gSceneTrainerParties[SCENE_TRAINER_COUNT] =',
    '{',
    '    [SCENE_TRAINER_ONE] = { .party = NO_ITEM_DEFAULT_MOVES(sSceneParty_One) },',
    '    [SCENE_TRAINER_TWO] = { .party = NO_ITEM_DEFAULT_MOVES(sSceneParty_Two) },',
    '};',
  ].join('\n');
  const fight = (label, row, extra) => [
    `${label}::`,
    '\tlock',
    '\tcleartrainerflag TRAINER_SCENE',
    `\tsetvar VAR_SCENE_TRAINER, SCENE_TRAINER_${row}`,
    ...(extra || []),
    `\ttrainerbattle_no_intro TRAINER_SCENE, ${label}_Defeat`,
    '\trelease',
    '\tend',
    '',
  ].join('\n');
  const goodScripts = fight('Map_EventScript_One', 'ONE') + fight('Map_EventScript_Two', 'TWO')
    + fight('NavelRock_Down01_EventScript_SceneFixtureFallback', 'COUNT');
  const goodMap = { object_events: [{ x: 1, y: 1, trainer_type: 'TRAINER_TYPE_NONE', trainer_sight_or_berry_tree_id: '0', script: 'Map_EventScript_One' }] };
  const accessor = [
    'void GetTrainerPartyFields(u16 trainerNum, struct TrainerPartyFields *out)',
    '{',
    '    out->partySize = gTrainers[trainerNum].partySize;',
    '}',
    'void GetTrainerIdentityFields(u16 trainerNum, struct TrainerIdentityFields *out)',
    '{',
    '    out->trainerName = gTrainers[trainerNum].trainerName;',
    '    out->trainerPic = gTrainers[trainerNum].trainerPic;',
    '}',
  ].join('\n');
  const base = () => ({
    constantsText,
    sceneText,
    scripts: [{ file: 'data/maps/Map/scripts.inc', text: goodScripts }],
    maps: [{ file: 'data/maps/Map/map.json', json: JSON.parse(JSON.stringify(goodMap)) }],
    sources: [{ file: 'src/battle_main.c', text: accessor }],
  });

  const clean = check(base());
  if (clean.length) fail(`clean tree fails:\n  ${clean.join('\n  ')}`);

  const expectFail = (label, mutate, rule) => {
    const inputs = base();
    mutate(inputs);
    const errs = check(inputs);
    if (!errs.some((e) => e.startsWith(`(${rule})`))) fail(`${label}: expected a (${rule}) failure, got ${JSON.stringify(errs)}`);
  };
  const setScripts = (t) => (i) => { i.scripts[0].text = t; };
  expectFail('index never set', setScripts(fight('Map_EventScript_One', 'ONE')), 1);
  expectFail('battle without setvar', setScripts(goodScripts + 'Map_EventScript_Bare::\n\tcleartrainerflag TRAINER_SCENE\n\ttrainerbattle_single TRAINER_SCENE, A, B\n\tend\n'), 2);
  expectFail('battle without cleartrainerflag', setScripts(goodScripts + 'Map_EventScript_NoClear::\n\tsetvar VAR_SCENE_TRAINER, SCENE_TRAINER_ONE\n\ttrainerbattle_single TRAINER_SCENE, A, B\n\tend\n'), 2);
  expectFail('special between setvar and battle', setScripts(fight('Map_EventScript_One', 'ONE', ['\tspecial HealPlayerParty']) + fight('Map_EventScript_Two', 'TWO')), 3);
  expectFail('call between setvar and battle', setScripts(fight('Map_EventScript_One', 'ONE', ['\tcall Common_EventScript_X']) + fight('Map_EventScript_Two', 'TWO')), 3);
  expectFail('defeat check on the shared ID', setScripts(goodScripts + 'Map_EventScript_Done::\n\tgoto_if_defeated TRAINER_SCENE, Map_EventScript_One\n\tend\n'), 4);
  expectFail('sighted scene trainer', (i) => { i.maps[0].json.object_events[0].trainer_type = 'TRAINER_TYPE_NORMAL'; i.maps[0].json.object_events[0].trainer_sight_or_berry_tree_id = '3'; }, 5);
  expectFail('fallback outside fixtures', setScripts(goodScripts + fight('Map_EventScript_Fallback', 'COUNT')), 6);
  expectFail('raw var value', setScripts(goodScripts.replace('SCENE_TRAINER_ONE\n', '0\n') + fight('Map_EventScript_One2', 'ONE')), 6);
  expectFail('row count mismatch', (i) => { i.constantsText = i.constantsText.replace('COUNT 2', 'COUNT 3'); }, 7);
  expectFail('direct party read', (i) => { i.sources.push({ file: 'src/battle_new.c', text: 'static u8 Peek(u16 id)\n{\n    return gTrainers[id].partySize;\n}\n' }); }, 8);
  expectFail('pointer party read', (i) => { i.sources.push({ file: 'src/battle_new.c', text: 'static u8 Peek(u16 id)\n{\n    const struct Trainer *t = &gTrainers[id];\n    return t->partyFlags;\n}\n' }); }, 8);
  const allowed = base();
  allowed.sources.push({ file: 'src/match_call.c', text: 'static void PopulateSpeciesFromTrainerParty(int id, u8 *s)\n{\n    party = gTrainers[id].party;\n}\n' });
  if (check(allowed).length) fail('ALLOWLIST entry still fails');
  expectFail('stray name read', (i) => { i.sources.push({ file: 'src/battle_message.c', text: 'u32 BattleStringExpandPlaceholders(const u8 *src, u8 *dst)\n{\n    toCpy = gTrainers[gTrainerBattleOpponent_B].trainerName;\n}\n' }); }, 9);
  expectFail('stray pic read', (i) => { i.sources.push({ file: 'src/battle_controller_opponent.c', text: 'static void OpponentHandleTrainerSlide(void)\n{\n    trainerPicId = gTrainers[gTrainerBattleOpponent_A].trainerPic;\n}\n' }); }, 9);
  const idAllowed = base();
  idAllowed.sources.push({ file: 'src/battle_main.c', text: 'static u8 CreateNPCTrainerParty(struct Pokemon *party, u16 trainerNum, bool8 firstTrainer)\n{\n    nameHash += gTrainers[trainerNum].trainerName[j];\n}\n' });
  if (check(idAllowed).length) fail('IDENTITY_ALLOWLIST entry still fails');
  expectFail('waitstate after dowildbattle', setScripts(goodScripts + 'Map_EventScript_Wild::\n\tsetwildbattle SPECIES_LAPRAS, 50\n\tdowildbattle\n\twaitstate\n\trelease\n\tend\n'), 10);
  if (check({ ...base(), scripts: [{ file: 'data/maps/Map/scripts.inc', text: goodScripts + 'Map_EventScript_Wild::\n\tsetwildbattle SPECIES_LAPRAS, 50\n\tdowildbattle\n\trelease\n\tend\n' }] }).length) fail('dowildbattle without waitstate still fails');
  console.log('check_scene_trainers: selftest ok (18 planted cases)');
}

function main() {
  const tree = loadTree();
  const errors = check(tree);
  const { names, count } = parseConstants(tree.constantsText);
  if (errors.length) {
    console.error(`check_scene_trainers: FAIL (${errors.length}):`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log(`check_scene_trainers: OK (${count} scene rows: ${names.join(', ')}; ${Object.keys(ALLOWLIST).length} allowlisted direct reader(s); ${Object.keys(IDENTITY_ALLOWLIST).length} identity-allowlisted reader(s))`);
}

module.exports = { check, parseConstants, parseRows, parseLabels, cFunctionLines, FIXTURE_LABELS, ALLOWLIST, IDENTITY_ALLOWLIST };

if (require.main === module) {
  if (process.argv.includes('--selftest')) selftest();
  else main();
}
