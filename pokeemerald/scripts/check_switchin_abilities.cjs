#!/usr/bin/env node
'use strict';

// Switch-in ability guard (C446).
//
// Cmd_switchineffects (src/battle_script_commands.c) runs the same instruction again until
// AbilityBattleEffects(ABILITYEFFECT_ON_SWITCHIN) returns 0. A case that pushes its message
// script every time it is asked therefore repeats the message forever: C436 found FEY FLAME and
// UNDERTOW freezing the game on every mid-battle switch, and C437 guarded them with
// gSpecialStatuses[battler].switchInMsgShown. This lint holds the rule for the next ability:
//   R1 a `case ABILITY_*` group of the ON_SWITCHIN block that calls
//      BattleScriptPushCursorAndCallback must test switchInMsgShown in an if-condition
//      before the push, and set it to 1.
//   R2 vanilla cases that end the loop another way are in ALLOWLIST, each with its reason; an
//      entry whose case is gone, or no longer pushes a script, fails as stale.
//   R3 the parser must have seen the real block: found, at least MIN_CASES groups, REQUIRED there.
// Output: `switchin_abilities: N cases, M push a script, 0 failures`; exit 1 on any failure.
// `--selftest` plants the failure shapes on in-memory copies; battle_util.c is never written.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BATTLE_UTIL = path.join(ROOT, 'src/battle_util.c');

const BLOCK_START = /^\s*case ABILITYEFFECT_ON_SWITCHIN:/;
const BLOCK_END = /^\s*case ABILITYEFFECT_ENDTURN:/;
const PUSH = 'BattleScriptPushCursorAndCallback';
const GUARD_TEST = /\bif\s*\(\s*!\s*\(?\s*gSpecialStatuses\[battler\]\.switchInMsgShown\s*\)?\s*\)/;
const GUARD_SET = /gSpecialStatuses\[battler\]\.switchInMsgShown\s*=\s*(1|TRUE)\s*;/;
const MIN_CASES = 8;
const REQUIRED = ['ABILITY_FEY_FLAME', 'ABILITY_UNDERTOW'];

// Group name (its labels joined by +) -> why the second ask returns 0 without switchInMsgShown.
const ALLOWLIST = {
  ABILITYEFFECT_SWITCH_IN_WEATHER: 'sets the weather bit each branch tests, so the second ask finds it set',
  ABILITY_DRIZZLE: 'sets B_WEATHER_RAIN_PERMANENT, the bit it tests',
  ABILITY_SAND_STREAM: 'sets B_WEATHER_SANDSTORM, which includes the permanent bit it tests',
  ABILITY_DROUGHT: 'sets B_WEATHER_SUN, which includes the permanent bit it tests',
  ABILITY_FORECAST: 'CastformDataTypeChange returns 0 once the type matches the weather',
  'ABILITY_CLOUD_NINE+ABILITY_AIR_LOCK': 'CastformDataTypeChange returns 0 once every Castform is back to normal',
};

// Comments blanked, line breaks kept, so a commented-out guard does not count.
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (c) => c.replace(/[^\n]/g, ' '));
}

// [{ name, line, body }] for the case groups directly inside `switch (gLastUsedAbility)`, or null.
function parseCases(text) {
  const lines = stripComments(text).split('\n');
  const start = lines.findIndex((l) => BLOCK_START.test(l));
  const end = start < 0 ? -1 : lines.findIndex((l, i) => i > start && BLOCK_END.test(l));
  if (start < 0 || end < 0) return null;
  const sw = lines.findIndex((l, i) => i > start && i < end && /switch \(gLastUsedAbility\)/.test(l));
  if (sw < 0) return null;
  const groups = [];
  let depth = 0;
  let open = null; // group still collecting labels (nothing but labels since the last one)
  for (let i = sw + 1; i < end; i++) {
    const label = depth === 1 && lines[i].match(/^\s*case (\w+)\s*:(.*)$/);
    if (label) {
      if (open) open.labels.push(label[1]);
      else groups.push(open = { labels: [label[1]], line: i + 1, body: '' });
      if (label[2].trim()) { open.body += `${label[2]}\n`; open = null; }
    } else if (depth >= 1 && groups.length) {
      groups[groups.length - 1].body += `${lines[i]}\n`;
      if (lines[i].trim()) open = null;
    }
    for (const ch of lines[i]) {
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    if (depth === 0 && groups.length) break; // end of the inner switch
  }
  return groups.map((g) => ({ name: g.labels.join('+'), labels: g.labels, line: g.line, body: g.body }));
}

function check(text, allowlist = ALLOWLIST) {
  const cases = parseCases(text);
  if (!cases) return { failures: ['parser: the ABILITYEFFECT_ON_SWITCHIN block was not found in battle_util.c'], cases: [], pushing: 0 };
  const failures = [];
  if (cases.length < MIN_CASES) failures.push(`parser: only ${cases.length} switch-in cases, expected at least ${MIN_CASES}`);
  for (const name of REQUIRED) {
    if (!cases.some((c) => c.labels.includes(name))) failures.push(`parser: ${name} is not in the switch-in block`);
  }
  let pushing = 0;
  for (const c of cases) {
    const at = c.body.indexOf(PUSH);
    if (at < 0) continue;
    pushing++;
    if (allowlist[c.name]) continue;
    const test = c.body.search(GUARD_TEST);
    const missing = [];
    if (test < 0 || test > at) missing.push('does not test `!gSpecialStatuses[battler].switchInMsgShown` before the push');
    if (!GUARD_SET.test(c.body)) missing.push('never sets `gSpecialStatuses[battler].switchInMsgShown = 1`');
    if (missing.length) {
      failures.push(`battle_util.c:${c.line} ${c.name}: pushes a switch-in script but ${missing.join(' and ')}; the message repeats forever on a mid-battle switch (copy ABILITY_FEY_FLAME)`);
    }
  }
  for (const name of Object.keys(allowlist)) {
    const c = cases.find((x) => x.name === name);
    if (!c) failures.push(`ALLOWLIST: ${name} has no case in the block (stale entry)`);
    else if (!c.body.includes(PUSH)) failures.push(`ALLOWLIST: ${name} no longer pushes a script (stale entry)`);
  }
  return { failures, cases, pushing };
}

function selftest() {
  const live = fs.readFileSync(BATTLE_UTIL, 'utf8');
  let ok = true;
  const report = (good, label, res) => {
    console.log(`  ${good ? 'ok  ' : 'MISS'} ${label}${good ? '' : ` (got: ${res.failures.join(' | ') || 'no failures'})`}`);
    if (!good) ok = false;
  };
  // The planted copy must fail on the named ability and nothing else.
  const expectOnly = (label, text, pattern) => {
    const res = check(text);
    report(res.failures.length === 1 && pattern.test(res.failures[0]), label, res);
  };
  const expectSome = (label, res, pattern) => report(res.failures.some((f) => pattern.test(f)), label, res);
  // Replaces `from` once inside the FEY_FLAME case (or before `anchor`), and insists it was there.
  const plant = (from, to, anchor = 'case ABILITY_FEY_FLAME:') => {
    const base = live.indexOf(anchor);
    const at = live.indexOf(from, base);
    if (base < 0 || at < 0) throw new Error(`selftest: "${from}" not found after "${anchor}"`);
    return live.slice(0, at) + to + live.slice(at + from.length);
  };
  const TEST = 'if (!(gSpecialStatuses[battler].switchInMsgShown))';
  const SET = 'gSpecialStatuses[battler].switchInMsgShown = 1;';
  const customCase = (body) => plant('case ABILITY_FEY_FLAME:', `case ABILITY_NEW_CUSTOM:\n${body}\n                break;\n            case ABILITY_FEY_FLAME:`);

  const clean = check(live);
  report(clean.failures.length === 0, `current source passes (${clean.cases.length} cases)`, clean);
  expectOnly('(a) FEY_FLAME guard removed fails', plant(TEST, '').replace(SET, ''), /ABILITY_FEY_FLAME: .*does not test .*never sets/);
  expectOnly('(b) FEY_FLAME tests but never sets fails', plant(SET, ''), /ABILITY_FEY_FLAME: pushes a switch-in script but never sets/);
  expectOnly('(c) FEY_FLAME sets but never tests fails', plant(TEST, ''), /ABILITY_FEY_FLAME: pushes a switch-in script but does not test/);
  expectOnly('(d) commented-out set fails', plant(SET, `// ${SET}`), /ABILITY_FEY_FLAME: .*never sets/);
  expectOnly('(e) new unguarded custom case fails', customCase('                BattleScriptPushCursorAndCallback(BattleScript_New);\n                effect++;'), /ABILITY_NEW_CUSTOM: .*does not test .*never sets/);
  const guarded = check(customCase(`                ${TEST}\n                {\n                    ${SET}\n                    BattleScriptPushCursorAndCallback(BattleScript_New);\n                    effect++;\n                }`));
  report(guarded.failures.length === 0 && guarded.cases.length === clean.cases.length + 1, '(f) new guarded custom case passes', guarded);
  expectSome('(g) UNDERTOW missing fails', check(plant('case ABILITY_UNDERTOW:', 'case ABILITY_OTHER:')), /parser: ABILITY_UNDERTOW is not in the switch-in block/);
  expectSome('(h) block not found fails', check(live.replace('case ABILITYEFFECT_ON_SWITCHIN:', 'case ABILITYEFFECT_RENAMED:')), /block was not found/);
  const s = live.indexOf('case ABILITY_INTIMIDATE:', live.indexOf('case ABILITYEFFECT_ON_SWITCHIN:'));
  const e = live.indexOf('case ABILITYEFFECT_ENDTURN:', s);
  expectSome('(i) fewer than 8 cases fails', check(`${live.slice(0, s)}}\n            break;\n        ${live.slice(e)}`), /parser: only 6 switch-in cases/);
  expectSome('(j) stale allowlist entry fails', check(live, { ...ALLOWLIST, ABILITY_GONE: 'x' }), /ABILITY_GONE has no case/);
  console.log(ok ? 'check_switchin_abilities selftest: OK' : 'check_switchin_abilities selftest: FAILED');
  return ok;
}

function main() {
  if (process.argv.includes('--selftest')) process.exit(selftest() ? 0 : 1);
  const res = check(fs.readFileSync(BATTLE_UTIL, 'utf8'));
  for (const f of res.failures) console.log(`FAIL ${f}`);
  console.log(`switchin_abilities: ${res.cases.length} cases, ${res.pushing} push a script, ${res.failures.length} failures`);
  process.exit(res.failures.length ? 1 : 0);
}

if (require.main === module) main();

module.exports = { check, parseCases, ALLOWLIST };
