#!/usr/bin/env node
'use strict';

// Quest-chain guard (C428-C429, tech-debt 425 + 426-428): every saga gate has a setter its entry reaches,
// whatever side quests the player did and whether they caught or beat each legend.
//
// C425-C427 each found a saga step that no player could pass, for the same reason: the script that
// should set the next gate first checks side-quest flags (Hartley's quest at the Weather Institute,
// the Pacifidlog elder's quest) or a gate only one NPC sets (the Room 9 researcher), so a player
// with the "wrong" side-quest history never reaches the setter. Playtests only cover the histories
// someone thought of; this lint walks the script for every history at once. C429 found the same
// class one level up: Birch's saga read FLAG_CAUGHT_HO_OH alone, so a player who knocked HO-OH out
// was sent back to an empty cave forever (Q1c now demands a "beaten" case for every caught flag).
//
// scripts/data/quest_chains.json lists the saga steps in order:
//   {"step", "gate", "entry": "<MapDir> <label>", "state": {"set", "unset", "vars"}, "cases"?, "known"?,
//    "retryOn"?, "catchOnly"?, "playerResolves"?}
//   gate: "FLAG_X" (setflag), ["FLAG_A", "FLAG_B"] (any one setflag), {"var": "VAR_Y", "value": n}
//         (setvar to that value; n may be a constant name) or {"clear": "FLAG_X"} (clearflag).
//   state: what is known true at that point of the saga. cases: extra states, each merged over
//   `state` and checked on its own (a step that must work after a catch OR a defeat).
//   known: a real failure that needs new dialogue; reported, not failing. A known step that
//   passes fails ("stale known"), so the field is removed once the fix lands.
//   retryOn: {"<label>": "<reason>"}: a path that arrives at one of these labels (jump, call or
//   fall-through) passes. Use it for outcomes that leave the step re-enterable with the world
//   unchanged (ran from a legend: no flag set, the map shows it again on re-entry).
//   catchOnly: {"FLAG_CAUGHT_X": "<reason>"}: excuses that flag from Q1c. Only for a script that
//   genuinely needs the catch (it hands the caught mon back, say); never to silence a saga NPC.
//   playerResolves: {"VAR_or_FLAG": "<how>"}: a flag/var the player can change in place; its
//   branches are existential like a player choice.
//
// Q1a  the entry label is an object/coord/bg event script of that map (map.json) or one of its
//      map scripts (scripts.inc header: map_script / map_script_2 tables), and the map is reached
//      from LITTLEROOT (scripts/lib/world_graph.cjs, the same graph as check_world_graph W1).
//      An object hidden by a flag the state sets fails too.
// Q1b  walk the entry script symbolically (labels of every data/maps/*/scripts.inc,
//      data/scripts/*.inc and data/event_scripts.s; code falls through labels like the assembler):
//        - a flag/var in the state decides its branch;
//        - VAR_RESULT right after a player choice (yesnobox, msgbox MSGBOX_YESNO, multichoice*)
//          is existential: one branch reaching the setter is enough;
//        - every other flag/var is universal: BOTH branches must reach the setter, so a side-quest
//          flag the state does not mention can never shadow the gate. A branch taken records the
//          assumption, so the same flag later on that path agrees with it;
//        - checkplayergender (C430) sets VAR_RESULT to MALE or FEMALE, nothing else: the save's
//          gender is fixed, so both genders are universal (each must reach the setter) and a later
//          check on the same path agrees. A state may pin it with "vars": {"PLAYER_GENDER": "MALE"};
//        - call inlines the callee (goto inside it keeps the call stack, return goes back);
//        - setflag/clearflag/setvar on the path update what is known;
//        - reaching end (or return with no caller) before the gate's setter fails that path.
//      Failure: `Q1 <step> [case n: …]: <entry> does not reach <gate> when <flag> is <set/unset> (path: …)`.
// Q1c  outcome symmetry. For every FLAG_CAUGHT_<X> in a step's state.set or any cases[].set whose
//      FLAG_DEFEATED_<X> exists in include/constants/flags.h, some case (merged over state) must set
//      FLAG_DEFEATED_<X> and unset FLAG_CAUGHT_<X>: a player who beat the legend instead must pass
//      too. A gate of FLAG_CAUGHT_<X> without FLAG_DEFEATED_<X> fails the same way. Both are
//      excused only by catchOnly with a reason; a catchOnly entry nothing needs fails as stale.
//
// Usage: node scripts/check_quest_chain.cjs [--selftest]   (make check_quest_chain, in check_all)
// Selftest: synthetic walker cases (incl. retryOn and Q1c), then scripts/data/quest_chain_fixtures/*.inc,
// each headed by `@ fixture: {json}` ({"expect": "fail"|"pass", "mentions"?, "step"} or
// {"rule": "Q1a", "step"}): the pre-fix C425/C426/C427/C429 dispatch scripts must fail, copies of
// current ones must pass, and an entry no event uses must fail Q1a. Fixture labels resolve inside
// the fixture file only.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CHAINS = path.join(__dirname, 'data', 'quest_chains.json');
const FIXTURES = path.join(__dirname, 'data', 'quest_chain_fixtures');
const MIN_STEPS = 10;
const MAX_VISITS = 200000;
const MAX_TALKS = 4; // the first talk and up to 3 more after one-shot lines

// ---- constants -----------------------------------------------------------------------------

let constCache = null;
function constants() {
  if (constCache) return constCache;
  const defs = new Map([['TRUE', '1'], ['FALSE', '0'], ['YES', '1'], ['NO', '0']]);
  const dir = path.join(ROOT, 'include', 'constants');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.h'))) {
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      const m = /^\s*#define\s+(\w+)\s+(.+?)\s*(\/\/.*|\/\*.*)?$/.exec(line);
      if (m && !defs.has(m[1])) defs.set(m[1], m[2]);
    }
  }
  const cache = new Map();
  const resolve = (name, depth = 0) => {
    if (/^-?(0x[0-9a-fA-F]+|\d+)$/.test(name)) return Number(name);
    if (cache.has(name)) return cache.get(name);
    if (depth > 20 || !defs.has(name)) return undefined;
    let expr = defs.get(name);
    let ok = true;
    expr = expr.replace(/[A-Za-z_]\w*/g, (id) => {
      if (/^0x/i.test(id)) return id;
      const v = resolve(id, depth + 1);
      if (v === undefined) ok = false;
      return String(v);
    });
    let value;
    if (ok && /^[\d\sxa-fA-F+\-*/()<>|&~]+$/.test(expr)) {
      try { value = Number(Function(`"use strict"; return (${expr});`)()); } catch { value = undefined; }
    }
    if (value !== undefined && Number.isNaN(value)) value = undefined;
    cache.set(name, value);
    return value;
  };
  constCache = { resolve };
  return constCache;
}
const num = (v) => constants().resolve(String(v).trim());

// ---- parsing -------------------------------------------------------------------------------

// One script file → { lines: [{label?} | {cmd, args, line}], labels: Map<label, index> }.
function parseScripts(text, file) {
  const lines = [];
  const labels = new Map();
  text.split('\n').forEach((raw, i) => {
    const s = raw.replace(/@.*$/, '').replace(/\/\/.*$/, '').trim();
    if (!s) return;
    const lab = /^(\w+)::?$/.exec(s);
    if (lab) {
      labels.set(lab[1], lines.length);
      lines.push({ label: lab[1], file, line: i + 1 });
      return;
    }
    if (s.startsWith('.') && !s.startsWith('.2byte')) {
      lines.push({ cmd: s.split(/\s+/)[0], args: [], file, line: i + 1 }); // .string, .byte, .include: data
      return;
    }
    const m = /^(\w+)\s*(.*)$/.exec(s);
    if (!m) return;
    const args = m[2] ? m[2].split(',').map((a) => a.trim()) : [];
    lines.push({ cmd: m[1], args, file, line: i + 1 });
  });
  return { lines, labels };
}

let globalCache = null;
function globalScripts() {
  if (globalCache) return globalCache;
  const files = [path.join(ROOT, 'data', 'event_scripts.s')];
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'scripts')).sort()) {
    if (f.endsWith('.inc')) files.push(path.join(ROOT, 'data', 'scripts', f));
  }
  const mapsDir = path.join(ROOT, 'data', 'maps');
  for (const d of fs.readdirSync(mapsDir).sort()) {
    const p = path.join(mapsDir, d, 'scripts.inc');
    if (fs.existsSync(p)) files.push(p);
  }
  globalCache = scriptSet(files.map((f) => parseScripts(fs.readFileSync(f, 'utf8'), path.relative(ROOT, f))));
  return globalCache;
}

// A set of parsed files with one label table: label → {file index, line index}.
function scriptSet(parsed) {
  const where = new Map();
  parsed.forEach((p, fi) => {
    for (const [label, li] of p.labels) if (!where.has(label)) where.set(label, { fi, li });
  });
  return { parsed, where };
}

// ---- Q1b: the symbolic walk ----------------------------------------------------------------

const CHOICE_CMDS = new Set(['yesnobox', 'multichoice', 'multichoicedefault', 'multichoicegrid', 'dynmultichoice', 'dynmultipush']);
const RESULT_CMDS = new Set(['checkitem', 'checkitemspace', 'checkitemtype', 'checkpcitem', 'checkdecor', 'checkdecorspace',
  'checkpartymove', 'checkmoney', 'checkcoins', 'getpartysize', 'givemon', 'giveegg', 'giveitem',
  'giveitem_msg', 'givedecoration', 'adddecoration', 'additem', 'removeitem', 'checkmonmodernfatefulencounter', 'random',
  'getpricereduction', 'checkfieldmove', 'checkobjectat', 'getplayerxy', 'specialvar', 'checktrainerflag']);
const GENDER = 'PLAYER_GENDER'; // pseudo-var: the save's gender (MALE 0 / FEMALE 1), set by checkplayergender
const BRANCH_RE = /^(goto|call)_if_(set|unset|eq|ne|lt|ge|le|gt|defeated|not_defeated)$/;
const CMP = { eq: (a, b) => a === b, ne: (a, b) => a !== b, lt: (a, b) => a < b, ge: (a, b) => a >= b, le: (a, b) => a <= b, gt: (a, b) => a > b };
const NEG = { eq: 'ne', ne: 'eq', lt: 'ge', ge: 'lt', le: 'gt', gt: 'le' };
const OP = { eq: '==', ne: '!=', lt: '<', ge: '>=', le: '<=', gt: '>' };

function gateSpec(gate) {
  if (typeof gate === 'string') return { kind: 'set', flags: [gate], text: gate };
  if (Array.isArray(gate)) return { kind: 'set', flags: gate, text: gate.join(' or ') };
  if (gate && gate.clear) return { kind: 'clear', flags: [gate.clear], text: `clearflag ${gate.clear}` };
  if (gate && gate.var) {
    const value = num(gate.value);
    if (value === undefined) throw new Error(`quest_chain: gate value ${gate.value} does not resolve`);
    return { kind: 'var', var: gate.var, value, text: `${gate.var} = ${gate.value}` };
  }
  throw new Error(`quest_chain: bad gate ${JSON.stringify(gate)}`);
}

function initialEnv(state) {
  const flags = new Map();
  for (const f of state.set || []) flags.set(f, true);
  for (const f of state.unset || []) flags.set(f, false);
  const vars = new Map();
  for (const [k, v] of Object.entries(state.vars || {})) {
    const n = num(v);
    if (n === undefined) throw new Error(`quest_chain: state var ${k} value ${v} does not resolve`);
    vars.set(k, n);
  }
  return { flags, vars, choice: new Set(), cmp: null, assumed: [] };
}

const cloneEnv = (e) => ({ flags: new Map(e.flags), vars: new Map(e.vars), choice: new Set(e.choice), cmp: e.cmp, assumed: e.assumed.slice(),
  talk: e.talk, talkStart: e.talkStart, writes: new Set(e.writes), talkStartFlags: e.talkStartFlags });
const envKey = (e) => JSON.stringify([[...e.flags].sort(), [...e.vars].sort(), [...e.choice].sort(), e.cmp, e.talk, [...e.writes].sort()]);

/**
 * Walks `entry` in `scripts` (a scriptSet). Returns null when every required path reaches the gate,
 * else { why, path, assumed }: the first failing path and the universal assumptions it made.
 */
function walk(scripts, entry, gate, state, opts = {}) {
  const g = gateSpec(gate);
  const resolves = new Set(opts.playerResolves || []);
  const retry = new Set(opts.retry || []);
  const maxTalks = opts.talks ?? MAX_TALKS;
  const start = scripts.where.get(entry);
  if (!start) return { why: `label ${entry} not found`, path: [entry], assumed: [] };
  let visits = 0;
  const memo = new Map();
  const onStack = new Set();

  const reached = (cmd, args, env) => {
    if (g.kind === 'set' && cmd === 'setflag') return g.flags.includes(args[0]);
    if (g.kind === 'clear' && cmd === 'clearflag') return g.flags.includes(args[0]);
    if (g.kind === 'var' && cmd === 'setvar' && args[0] === g.var) return num(args[1]) === g.value;
    return false;
  };

  // pos: {fi, li}; stack: array of return positions; trail: labels so far.
  function run(pos, stack, env, trail) {
    for (;;) {
      if (++visits > MAX_VISITS) return { why: `gave up after ${MAX_VISITS} steps`, path: trail, assumed: env.assumed };
      const file = scripts.parsed[pos.fi];
      const st = file.lines[pos.li];
      if (!st) return { why: `ran off the end of ${file.lines.length ? file.lines[file.lines.length - 1].file : 'a file'}`, path: trail, assumed: env.assumed };
      const key = `${pos.fi}:${pos.li}|${stack.map((p) => `${p.fi}:${p.li}`).join(',')}|${envKey(env)}`;
      if (st.label) {
        trail = trail.concat(st.label);
        if (retry.has(st.label)) return null; // retryOn: the step stays re-enterable, world unchanged
        if (memo.has(key)) {
          const r = memo.get(key);
          return r && { ...r, path: trail.concat(r.path.slice(1)), assumed: env.assumed.concat(r.assumed) };
        }
        if (onStack.has(key)) return { why: 'loops without reaching it', path: trail, assumed: env.assumed };
        onStack.add(key);
        const base = env.assumed.length;
        const sub = { ...env, assumed: [] };
        const r = step(st, { fi: pos.fi, li: pos.li + 1 }, stack, sub, [st.label]);
        onStack.delete(key);
        memo.set(key, r);
        return r && { ...r, path: trail.concat(r.path.slice(1)), assumed: env.assumed.slice(0, base).concat(r.assumed) };
      }
      return step(null, pos, stack, env, trail);
    }
  }

  const jump = (label, stack, env, trail) => {
    const to = scripts.where.get(label);
    if (!to) return { why: `goes to ${label}, not found (treated as end)`, path: trail.concat(label), assumed: env.assumed };
    return run(to, stack, env, trail);
  };
  const callTo = (label, ret, stack, env, trail) => jump(label, stack.concat([ret]), env, trail);

  // Runs straight-line code from pos until a branch or terminal.
  function step(_label, pos, stack, env, trail) {
    env = cloneEnv(env);
    for (;;) {
      if (++visits > MAX_VISITS) return { why: `gave up after ${MAX_VISITS} steps`, path: trail, assumed: env.assumed };
      const file = scripts.parsed[pos.fi];
      const st = file.lines[pos.li];
      if (!st) return { why: 'ran off the end of the file', path: trail, assumed: env.assumed };
      if (st.label) return run(pos, stack, env, trail); // fall through into the next label
      const next = { fi: pos.fi, li: pos.li + 1 };
      const { cmd, args } = st;
      if (reached(cmd, args, env)) return null;
      switch (cmd) {
        case 'end':
          return talkAgain(env, trail, 'ends');
        case 'return':
          if (!stack.length) return talkAgain(env, trail, 'returns with no caller');
          return run(stack[stack.length - 1], stack.slice(0, -1), env, trail);
        case 'goto':
          return jump(args[0], stack, env, trail);
        case 'call':
          return callTo(args[0], next, stack, env, trail);
        case 'setflag': env.flags.set(args[0], true); env.writes.add(args[0]); break;
        case 'clearflag': env.flags.set(args[0], false); env.writes.add(args[0]); break;
        case 'setvar': {
          if (isSaved(args[0])) env.writes.add(args[0]);
          const v = num(args[1]);
          if (v === undefined) env.vars.delete(args[0]); else env.vars.set(args[0], v);
          env.choice.delete(args[0]);
          break;
        }
        case 'copyvar': case 'addvar': case 'subvar':
          env.vars.delete(args[0]); env.choice.delete(args[0]);
          if (isSaved(args[0])) env.writes.add(args[0]);
          break;
        case 'compare':
          env.cmp = { a: args[0], b: args[1] }; break;
        case 'msgbox':
          if (args[1] === 'MSGBOX_YESNO') { env.vars.delete('VAR_RESULT'); env.choice.add('VAR_RESULT'); }
          break;
        case 'special':
          env.vars.delete('VAR_RESULT'); env.choice.delete('VAR_RESULT'); break;
        case 'switch':
          return doSwitch(args[0], next, stack, env, trail);
        case 'checkplayergender':
          return doGender(next, stack, env, trail);
        default:
          if (CHOICE_CMDS.has(cmd)) { env.vars.delete('VAR_RESULT'); env.choice.add('VAR_RESULT'); break; }
          if (RESULT_CMDS.has(cmd)) {
            const v = cmd === 'specialvar' || cmd === 'random' && args.length > 1 ? args[0] : 'VAR_RESULT';
            env.vars.delete(v); env.choice.delete(v);
            break;
          }
          if (cmd.startsWith('trainerbattle')) return doTrainer(args, next, stack, env, trail);
          if (BRANCH_RE.test(cmd)) return doBranch(cmd, args, next, stack, env, trail);
      }
      pos = next;
    }
  }

  // The script ended without the gate. If it changed saved state (a one-shot line set its flag),
  // the player talks again: walk the entry once more with that state, up to maxTalks talks.
  function talkAgain(env, trail, why) {
    const fail = { why, path: trail, assumed: env.assumed };
    if (env.talk >= maxTalks || !wroteSomething(env)) return fail;
    const e = cloneEnv(env);
    for (const k of [...e.vars.keys()]) if (!isSaved(k)) e.vars.delete(k);
    for (const k of [...e.flags.keys()]) if (/^FLAG_TEMP_/.test(k) && !env.talkStartFlags.has(k)) e.flags.delete(k);
    e.choice = new Set();
    e.cmp = null;
    e.talk = env.talk + 1;
    e.talkStart = snapshot(e);
    e.writes = new Set();
    e.talkStartFlags = new Set(e.flags.keys());
    return jump(entry, [], e, [`[talk ${e.talk}]`]);
  }

  // Each branch: {take: () => result, assume: string|null}. mode: 'det' | 'all' | 'any'.
  function fork(mode, branches) {
    let first = null;
    for (const b of branches) {
      const r = b.take();
      if (mode === 'any' && !r) return null;
      if (mode === 'all' && r) return r;
      if (r && !first) first = r;
    }
    return mode === 'any' ? first : null;
  }

  function doBranch(cmd, args, next, stack, env, trail) {
    const [, kind, test] = BRANCH_RE.exec(cmd);
    const isCall = kind === 'call';
    const target = args[args.length - 1];
    const taken = (e) => (isCall ? callTo(target, next, stack, e, trail) : jump(target, stack, e, trail));
    const notTaken = (e) => run(next, stack, e, trail);
    if (test === 'set' || test === 'unset' || test === 'defeated' || test === 'not_defeated') {
      const flag = args[0];
      const want = test === 'set' || test === 'defeated';
      if (env.flags.has(flag)) return env.flags.get(flag) === want ? taken(env) : notTaken(env);
      const assume = (val) => {
        const e = cloneEnv(env);
        e.flags.set(flag, val);
        e.assumed.push(`${flag} is ${val ? 'set' : 'unset'}`);
        return e;
      };
      return fork(resolves.has(flag) ? 'any' : 'all', [{ take: () => taken(assume(want)) }, { take: () => notTaken(assume(!want)) }]);
    }
    // Comparison: 3-arg form, or 1-arg after `compare`.
    let a, b;
    if (args.length >= 3) [a, b] = args;
    else if (env.cmp) ({ a, b } = env.cmp);
    else return fork('all', [{ take: () => taken(env) }, { take: () => notTaken(env) }]);
    const bv = num(b) !== undefined ? num(b) : env.vars.get(b);
    const av = env.vars.get(a);
    if (av !== undefined && bv !== undefined) return CMP[test](av, bv) ? taken(env) : notTaken(env);
    const choice = env.choice.has(a) || resolves.has(a);
    const assume = (t) => {
      const e = cloneEnv(env);
      if (t === 'eq' && bv !== undefined) { e.vars.set(a, bv); e.choice.delete(a); }
      if (!choice) e.assumed.push(`${a} ${OP[t]} ${b}`);
      return e;
    };
    return fork(choice ? 'any' : 'all', [{ take: () => taken(assume(test)) }, { take: () => notTaken(assume(NEG[test])) }]);
  }

  // The save's gender is MALE or FEMALE (never neither), fixed for the whole walk: both universal.
  function doGender(next, stack, env, trail) {
    const as = (g, assume) => {
      const e = cloneEnv(env);
      e.vars.set(GENDER, g);
      e.vars.set('VAR_RESULT', g);
      e.choice.delete('VAR_RESULT');
      if (assume) e.assumed.push(`the player is ${g === num('FEMALE') ? 'FEMALE' : 'MALE'}`);
      return e;
    };
    if (env.vars.has(GENDER)) return run(next, stack, as(env.vars.get(GENDER), false), trail);
    return fork('all', [{ take: () => run(next, stack, as(num('MALE'), true), trail) }, { take: () => run(next, stack, as(num('FEMALE'), true), trail) }]);
  }

  function doSwitch(v, next, stack, env, trail) {
    const cases = [];
    let pos = next;
    for (;;) {
      const st = scripts.parsed[pos.fi].lines[pos.li];
      if (!st || st.label || st.cmd !== 'case') break;
      cases.push({ value: st.args[0], label: st.args[1] });
      pos = { fi: pos.fi, li: pos.li + 1 };
    }
    const known = env.vars.get(v);
    if (known !== undefined) {
      const hit = cases.find((c) => num(c.value) === known);
      return hit ? jump(hit.label, stack, env, trail) : run(pos, stack, env, trail);
    }
    const choice = env.choice.has(v) || resolves.has(v);
    const branches = cases.map((c) => ({ take: () => {
      const e = cloneEnv(env);
      if (num(c.value) !== undefined) e.vars.set(v, num(c.value));
      if (!choice) e.assumed.push(`${v} == ${c.value}`);
      return jump(c.label, stack, e, trail);
    } }));
    branches.push({ take: () => {
      const e = cloneEnv(env);
      if (!choice) e.assumed.push(`${v} matches no case`);
      return run(pos, stack, e, trail);
    } });
    return fork(choice ? 'any' : 'all', branches);
  }

  // trainerbattle_*: already beaten → the script goes on; first win → the post-battle script, else ends.
  function doTrainer(args, next, stack, env, trail) {
    const post = args.slice(1).find((a) => scripts.where.has(a) && !/_Text_/.test(a));
    const trainer = args[0];
    const beaten = cloneEnv(env); beaten.assumed.push(`${trainer} is beaten`);
    const fresh = cloneEnv(env); fresh.assumed.push(`${trainer} is not beaten`);
    return fork('all', [
      { take: () => run(next, stack, beaten, trail) },
      { take: () => (post ? jump(post, stack, fresh, trail) : { why: 'ends after the battle', path: trail, assumed: fresh.assumed }) },
    ]);
  }

  const env0 = initialEnv(state);
  env0.talk = 1;
  env0.talkStart = snapshot(env0);
  env0.writes = new Set();
  env0.talkStartFlags = new Set(env0.flags.keys());
  return run(start, [], env0, []);
}

// Saved state survives the end of a talk; script temps (VAR_RESULT, VAR_0x8000-, VAR_TEMP_*) do not.
const isSaved = (name) => !/^VAR_(RESULT|0x8\w+|TEMP_\w+|LAST_TALKED|FACING|SPECIAL_\w+)$/.test(name);
const snapshot = (e) => new Map([...e.flags, ...[...e.vars].filter(([k]) => isSaved(k))]);
// True when this talk's script wrote a saved flag/var to a value it did not have when the talk began
// (assumptions made at branches are not writes).
const wroteSomething = (e) => [...e.writes].some((k) => {
  const now = e.flags.has(k) ? e.flags.get(k) : e.vars.get(k);
  return now === undefined || !e.talkStart.has(k) || e.talkStart.get(k) !== now;
});

// ---- Q1a: the entry is an event of a reached map --------------------------------------------

function mapEvents(mapDir) {
  const jp = path.join(ROOT, 'data', 'maps', mapDir, 'map.json');
  if (!fs.existsSync(jp)) return null;
  const json = JSON.parse(fs.readFileSync(jp, 'utf8'));
  const uses = [];
  for (const o of json.object_events || []) uses.push({ kind: 'object', script: o.script, flag: o.flag, x: o.x, y: o.y });
  for (const c of json.coord_events || []) uses.push({ kind: 'coord', script: c.script, x: c.x, y: c.y });
  for (const b of json.bg_events || []) uses.push({ kind: 'bg', script: b.script, x: b.x, y: b.y });
  const sp = path.join(ROOT, 'data', 'maps', mapDir, 'scripts.inc');
  if (fs.existsSync(sp)) {
    for (const line of fs.readFileSync(sp, 'utf8').split('\n')) {
      const m = /^\s*map_script(?:_2)?\s+(.+)$/.exec(line.replace(/@.*$/, ''));
      if (m) uses.push({ kind: 'map script', script: m[1].split(',').pop().trim() });
    }
  }
  return { id: json.id, uses };
}

function q1a(step, reach) {
  const [mapDir, label] = step.entry.split(/\s+/);
  const ev = mapEvents(mapDir);
  if (!ev) return `Q1a ${step.step}: no map ${mapDir}`;
  const use = ev.uses.find((u) => u.script === label);
  if (!use) return `Q1a ${step.step}: ${label} is not an event or map script of ${mapDir} (no object/coord/bg event or map_script uses it)`;
  if (reach && !reach.has(ev.id)) return `Q1a ${step.step}: ${mapDir} (${ev.id}) is not reached from LITTLEROOT (check_world_graph W1)`;
  const set = new Set(step.state.set || []);
  if (use.kind === 'object' && use.flag && set.has(use.flag)) return `Q1a ${step.step}: the ${label} object at ${use.x},${use.y} is hidden (${use.flag} is set in the state)`;
  return null;
}

// ---- running steps ---------------------------------------------------------------------------

function mergeState(base, extra) {
  const set = new Set([...(base.set || []), ...(extra.set || [])]);
  const unset = new Set([...(base.unset || []), ...(extra.unset || [])]);
  for (const f of extra.set || []) unset.delete(f);
  for (const f of extra.unset || []) set.delete(f);
  return { set: [...set], unset: [...unset], vars: { ...(base.vars || {}), ...(extra.vars || {}) } };
}

function describe(step, r, caseIdx) {
  const gate = gateSpec(step.gate).text;
  const assumed = [...new Set(r.assumed)];
  const when = assumed.length ? ` when ${assumed.join(', ')}` : '';
  const cs = caseIdx === undefined ? null : step.cases[caseIdx];
  const parts = cs ? [...(cs.set || []).map((f) => `${f} set`), ...(cs.unset || []).map((f) => `${f} unset`)] : [];
  const c = caseIdx === undefined ? '' : ` [case ${caseIdx + 1}${parts.length ? `: ${parts.join(', ')}` : ''}]`;
  const p = r.path.length > 14 ? [...r.path.slice(0, 5), '…', ...r.path.slice(-8)] : r.path;
  return `Q1 ${step.step}${c}: ${step.entry} does not reach ${gate}${when} (${r.why}; path: ${p.join(' → ')})`;
}

// ---- Q1c: a beaten legend counts as well as a caught one ------------------------------------

let flagNames = null;
function definedFlags() {
  if (flagNames) return flagNames;
  flagNames = new Set();
  for (const line of fs.readFileSync(path.join(ROOT, 'include', 'constants', 'flags.h'), 'utf8').split('\n')) {
    const m = /^\s*#define\s+(FLAG_\w+)\s/.exec(line);
    if (m) flagNames.add(m[1]);
  }
  return flagNames;
}

// Pure: one step + the set of defined flag names → list of Q1c failure strings.
function q1c(step, defined) {
  const out = [];
  const catchOnly = step.catchOnly || {};
  const states = step.cases ? step.cases.map((c) => mergeState(step.state, c)) : [mergeState(step.state, {})];
  const assumed = new Set([...(step.state.set || []), ...(step.cases || []).flatMap((c) => c.set || [])]);
  const gateFlags = gateSpec(step.gate).flags || [];
  const needs = new Set();
  for (const caught of assumed) {
    const m = /^FLAG_CAUGHT_(\w+)$/.exec(caught);
    if (!m || !defined.has(`FLAG_DEFEATED_${m[1]}`)) continue;
    const beaten = `FLAG_DEFEATED_${m[1]}`;
    needs.add(caught);
    if (states.some((st) => st.set.includes(beaten) && st.unset.includes(caught))) continue;
    if (typeof catchOnly[caught] === 'string' && catchOnly[caught].trim()) continue;
    out.push(`Q1c ${step.step}: state assumes ${caught} but no case covers ${beaten} (a player who beat it instead); add a case or catchOnly with a reason`);
  }
  if (gateSpec(step.gate).kind === 'set') {
    for (const caught of gateFlags) {
      const m = /^FLAG_CAUGHT_(\w+)$/.exec(caught);
      if (!m || !defined.has(`FLAG_DEFEATED_${m[1]}`)) continue;
      const beaten = `FLAG_DEFEATED_${m[1]}`;
      needs.add(caught);
      if (gateFlags.includes(beaten)) continue;
      if (typeof catchOnly[caught] === 'string' && catchOnly[caught].trim()) continue;
      out.push(`Q1c ${step.step}: gate is ${caught} without ${beaten} (a player who beat it instead never passes); add it to the gate or catchOnly with a reason`);
    }
  }
  for (const [flag, reason] of Object.entries(catchOnly)) {
    if (typeof reason !== 'string' || !reason.trim()) out.push(`Q1c ${step.step}: catchOnly ${flag} needs a reason`);
    else if (!needs.has(flag)) out.push(`Q1c ${step.step}: stale catchOnly ${flag}: the step neither assumes nor gates on it`);
  }
  return out;
}

// Q1b over every state of a step (fixtures pass their own script set).
function walkStates(step, scripts) {
  const label = step.entry.split(/\s+/)[1];
  const states = step.cases ? step.cases.map((c) => mergeState(step.state, c)) : [step.state];
  const out = [];
  states.forEach((st, i) => {
    const r = walk(scripts, label, step.gate, st, { playerResolves: Object.keys(step.playerResolves || {}), retry: Object.keys(step.retryOn || {}) });
    if (r) out.push(describe(step, r, step.cases ? i : undefined));
  });
  return out;
}

// One step → list of failure strings.
function checkStep(step, scripts, reach) {
  const out = [];
  const a = q1a(step, reach);
  if (a) out.push(a);
  out.push(...q1c(step, definedFlags()));
  out.push(...walkStates(step, scripts));
  return out;
}

function loadChains() {
  return JSON.parse(fs.readFileSync(CHAINS, 'utf8'));
}

function main() {
  const wg = require('./lib/world_graph.cjs');
  const reach = wg.reachableFrom(wg.loadGraph());
  const scripts = globalScripts();
  const chains = loadChains();
  const errors = [];
  const known = [];
  for (const step of chains) {
    const fails = checkStep(step, scripts, reach);
    if (step.known) {
      if (fails.length) known.push(`KNOWN ${step.step}: ${step.known}\n    ${fails.join('\n    ')}`);
      else errors.push(`stale known: ${step.step} now passes Q1; remove its "known" field`);
    } else errors.push(...fails);
  }
  if (chains.length < MIN_STEPS) errors.push(`only ${chains.length} saga steps (< ${MIN_STEPS}): quest_chains.json lost rows`);
  for (const k of known) console.log(k);
  if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`check_quest_chain: ${errors.length} failure(s)`);
    process.exit(1);
  }
  console.log(`check_quest_chain OK: ${chains.length} saga steps, every gate reached from its entry under the saga state (Q1a event + W1 map, Q1b any side-quest history, Q1c caught or beaten); ${known.length} known`);
}

// ---- selftest --------------------------------------------------------------------------------

function selftest() {
  const results = [];
  const expect = (name, ok, detail) => results.push({ name, ok, detail });

  // Synthetic walker cases.
  const syn = (text) => scriptSet([parseScripts(text, 'synthetic')]);
  const S = { set: [], unset: [], vars: {} };
  const cases = [
    ['universal flag shadows the setter', `E::\n goto_if_set FLAG_SIDE, H\n setflag FLAG_GATE\n end\nH::\n end\n`, S, true],
    ['state decides the side flag', `E::\n goto_if_set FLAG_SIDE, H\n setflag FLAG_GATE\n end\nH::\n end\n`, { unset: ['FLAG_SIDE'] }, false],
    ['player choice is existential', `E::\n msgbox T, MSGBOX_YESNO\n goto_if_eq VAR_RESULT, NO, N\n setflag FLAG_GATE\n end\nN::\n end\n`, S, false],
    ['battle outcome is universal', `E::\n specialvar VAR_RESULT, GetBattleOutcome\n goto_if_eq VAR_RESULT, 1, W\n setflag FLAG_GATE\n end\nW::\n end\n`, S, true],
    ['call inlines and returns', `E::\n call C\n setflag FLAG_GATE\n end\nC::\n goto R\nR::\n return\n`, S, false],
    ['end inside a call ends the script', `E::\n call C\n setflag FLAG_GATE\n end\nC::\n end\n`, S, true],
    ['falls through labels', `E::\n setvar VAR_X, 2\nF::\n setflag FLAG_GATE\n end\n`, S, false],
    ['an assumption holds along the path', `E::\n goto_if_set FLAG_SIDE, A\n end\nA::\n goto_if_unset FLAG_SIDE, B\n setflag FLAG_GATE\n end\nB::\n end\n`, { set: ['FLAG_SIDE'] }, false],
    ['both branches reach it', `E::\n goto_if_set FLAG_SIDE, A\n setflag FLAG_GATE\n end\nA::\n setflag FLAG_GATE\n end\n`, S, false],
    ['gender is MALE or FEMALE, never neither', `E::\n checkplayergender\n goto_if_eq VAR_RESULT, MALE, A\n goto_if_eq VAR_RESULT, FEMALE, A\n end\nA::\n setflag FLAG_GATE\n end\n`, S, false],
    ['gender is universal: one gender skips the setter', `E::\n checkplayergender\n goto_if_eq VAR_RESULT, FEMALE, F\n setflag FLAG_GATE\n end\nF::\n end\n`, S, true],
    ['a pinned gender decides it', `E::\n checkplayergender\n goto_if_eq VAR_RESULT, FEMALE, F\n setflag FLAG_GATE\n end\nF::\n end\n`, { vars: { PLAYER_GENDER: 'MALE' } }, false],
    ['gender stays fixed along the path', `E::\n checkplayergender\n goto_if_ne VAR_RESULT, MALE, X\n checkplayergender\n goto_if_eq VAR_RESULT, FEMALE, F\nX::\n setflag FLAG_GATE\n end\nF::\n end\n`, S, false],
  ];
  for (const [name, text, state, shouldFail] of cases) {
    const r = walk(syn(text), 'E', 'FLAG_GATE', mergeState(S, state));
    expect(`synthetic: ${name}`, !!r === shouldFail, r ? describe({ step: 'syn', entry: 'X E', gate: 'FLAG_GATE' }, r) : 'passed');
  }
  // retryOn: running from a legend sets nothing and the map shows it again, so that path passes.
  const ran = `E::\n specialvar VAR_RESULT, GetBattleOutcome\n goto_if_eq VAR_RESULT, B_OUTCOME_RAN, R\n setflag FLAG_GATE\n end\nR::\n setvar VAR_0x8004, 1\n end\n`;
  const ranRetry = walk(syn(ran), 'E', 'FLAG_GATE', S, { retry: ['R'] });
  expect('synthetic: ran away, legend still there (retryOn passes)', !ranRetry, ranRetry ? describe({ step: 'syn', entry: 'X E', gate: 'FLAG_GATE' }, ranRetry) : 'passed');
  const ranNoRetry = walk(syn(ran), 'E', 'FLAG_GATE', S);
  expect('synthetic: ran away without retryOn fails', !!ranNoRetry, ranNoRetry ? 'failed as expected' : 'passed (should fail)');

  // Q1c: a step that assumes the bird was caught must also cover a player who fainted it.
  const bird = { step: 'syn-bird', gate: 'FLAG_GATE', entry: 'X E', state: { set: ['FLAG_CAUGHT_HO_OH'], unset: [] } };
  const birdFails = q1c(bird, definedFlags());
  const birdMsg = 'Q1c syn-bird: state assumes FLAG_CAUGHT_HO_OH but no case covers FLAG_DEFEATED_HO_OH (a player who beat it instead); add a case or catchOnly with a reason';
  const birdBoth = { ...bird, state: { set: [], unset: [] }, cases: [{ set: ['FLAG_CAUGHT_HO_OH'] }, { set: ['FLAG_DEFEATED_HO_OH'], unset: ['FLAG_CAUGHT_HO_OH'] }] };
  const birdBothFails = q1c(birdBoth, definedFlags());
  expect('synthetic: fainted the bird, saga still opens', birdFails.length === 1 && birdFails[0] === birdMsg && birdBothFails.length === 0,
    `caught only: ${birdFails.join(' | ') || 'passed'}; with a defeated case: ${birdBothFails.join(' | ') || 'passed'}`);
  const birdGate = q1c({ ...birdBoth, gate: 'FLAG_CAUGHT_HO_OH' }, definedFlags());
  const birdExcused = q1c({ ...bird, catchOnly: { FLAG_CAUGHT_HO_OH: 'synthetic' } }, definedFlags());
  expect('synthetic: catch-only gate fails, catchOnly with a reason excuses', birdGate.length === 1 && birdGate[0].startsWith('Q1c') && birdExcused.length === 0,
    `gate: ${birdGate.join(' | ') || 'passed'}; excused: ${birdExcused.join(' | ') || 'passed'}`);

  const varGate = walk(syn(`E::\n goto_if_eq VAR_W, 0, S\n end\nS::\n setvar VAR_W, ABNORMAL_WEATHER_ROUTE_114_SOUTH\n end\n`), 'E', { var: 'VAR_W', value: 'ABNORMAL_WEATHER_ROUTE_114_SOUTH' }, { vars: { VAR_W: 0 } });
  expect('synthetic: var gate with a constant', !varGate, varGate && varGate.why);

  // Fixtures: real scripts before and after the C425-C427 and C429 fixes.
  const files = fs.readdirSync(FIXTURES).filter((f) => f.endsWith('.inc')).sort();
  let q1bFail = 0, q1bPass = 0, q1aFail = 0;
  for (const f of files) {
    const text = fs.readFileSync(path.join(FIXTURES, f), 'utf8');
    const m = /^@ fixture: (\{.*\})\s*$/m.exec(text);
    if (!m) { expect(`fixture ${f}`, false, 'no `@ fixture: {json}` header'); continue; }
    const meta = JSON.parse(m[1]);
    const scripts = scriptSet([parseScripts(text, `fixtures/${f}`)]);
    let fails;
    if (meta.rule === 'Q1a') {
      fails = [q1a(meta.step, null)].filter(Boolean);
      const r = walk(scripts, meta.step.entry.split(/\s+/)[1], meta.step.gate, meta.step.state);
      if (r) fails.push(`(Q1b should pass in a Q1a plant) ${describe(meta.step, r)}`);
      const ok = fails.length === 1 && fails[0].startsWith('Q1a');
      if (ok) q1aFail++;
      expect(`fixture ${f} (Q1a plant fails)`, ok, fails.join(' | ') || 'passed');
      continue;
    }
    fails = checkStepScripts(meta.step, scripts);
    const ok = meta.expect === 'fail' ? fails.length > 0 && (!meta.mentions || fails.some((x) => x.includes(meta.mentions))) : fails.length === 0;
    if (ok && meta.expect === 'fail') q1bFail++;
    if (ok && meta.expect === 'pass') q1bPass++;
    expect(`fixture ${f} (${meta.expect === 'pass' ? 'passes' : 'fails'} Q1)`, ok, fails.join(' | ') || 'passed');
  }
  if (q1bFail < 3) expect('at least 3 pre-fix fixtures fail Q1b', false, `${q1bFail}`);
  if (q1bPass < 1) expect('at least 1 current fixture passes Q1b', false, `${q1bPass}`);
  if (q1aFail < 1) expect('at least 1 Q1a plant', false, `${q1aFail}`);

  // The live chain file parses and its gates resolve.
  try { for (const s of loadChains()) gateSpec(s.gate); expect('quest_chains.json gates resolve', true, ''); } catch (e) { expect('quest_chains.json gates resolve', false, e.message); }

  const failed = results.filter((r) => !r.ok);
  for (const r of results) if (process.argv.includes('--verbose')) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}: ${r.detail}`);
  for (const r of failed) console.error(`selftest FAIL: ${r.name}\n  ${r.detail}`);
  if (failed.length) process.exit(1);
  console.log(`check_quest_chain selftest OK (${results.length} cases: ${q1bFail} pre-fix fixtures fail Q1b, ${q1bPass} current pass, ${q1aFail} Q1a plant)`);
}

// Q1c + Q1b, over a given script set (fixtures resolve labels inside their own file).
function checkStepScripts(step, scripts) {
  return [...q1c(step, definedFlags()), ...walkStates(step, scripts)];
}

if (require.main === module) {
  if (process.argv.includes('--selftest')) selftest();
  else main();
}

module.exports = { walk, parseScripts, scriptSet, globalScripts, gateSpec, q1a, q1c, checkStep, mergeState };
