#!/usr/bin/env node
'use strict';

// World-graph guard (C424): no hack scene on a map nobody can enter.
//
// C423 found the C115 Ho-Oh encounter on CaveOfOrigin_UnusedRubySapphireMap3, a map no warp,
// connection or script led to; Birch's Primal Stirring waits on that catch, so the saga stopped
// there from C115 to C423. C424 opened a hole on Cave of Origin B1F (setholewarp). This lint
// walks the map graph of scripts/lib/world_graph.cjs (warps, connections, script warps,
// setholewarp/setdivewarp/..., fly spots, C warps) by BFS from MAP_LITTLEROOT_TOWN.
//
// W1  every map holding hack content is reachable. Hack content (rule, C424):
//       - a coord_event "trigger" whose check_coord_triggers coordKey is not in
//         scripts/data/vanilla_scene_keys.json (the classifier the DEAD pass uses);
//       - an object_event whose script is not 0x0 and whose "<Dir> <script>" is not in
//         scripts/data/vanilla_world.json objectScripts (pret/pokeemerald, pinned commit);
//       - every event of a map dir not in vanilla_world.json maps (a new map).
//     An unreached map with hack content FAILS. Unreached maps with none (vanilla orphans: unused
//     R/S maps, Pyramid square templates, contest halls) are INFO, never a failure.
//     W1_ALLOWLIST ("<Dir>" -> reason) for a real exception; a stale entry (now reached, or no
//     hack content) fails.
//     SCRIPT_ONLY rows: maps whose only way in is a script warp (ferries, dives, Frontier rooms,
//     Ho-Oh's chamber). Each must be reached, and unreached once every `script *` edge is dropped,
//     so a broken script-warp parser fails here instead of silently orphaning them.
// W2  every warp_event sits on a tile whose behaviour can fire a warp: world_graph WARP_BEHAVIORS
//     (src/field_control_avatar.c IsWarpMetatileBehavior + IsArrowWarpMetatileBehavior), read with
//     map_reach tileInfo. Exempt: a vanilla warp_event (its "<Dir> x,y" is in vanilla_world.json
//     warps: arrival points of script warps, trick-house doors, dive spots, doors setmetatile opens,
//     Frontier rooms, unused maps; counted as INFO by behaviour) and W2_ALLOWLIST ("<Dir> x,y" ->
//     reason) for a hack warp that is an arrival point only. A stale allowlist entry fails.
// Records floors (MIN_*) catch a parser that silently reads nothing.
//
// Usage: node scripts/check_world_graph.cjs [--selftest] [--info]   (--info lists vanilla orphans)
//   (run by `make check_world_graph`, part of `make check_all`)

const fs = require('fs');
const path = require('path');
const wg = require('./lib/world_graph.cjs');
const mapReach = require('./lib/map_reach.cjs');
const { coordKey } = require('./check_coord_triggers.cjs');

const ROOT = path.join(__dirname, '..');
const VANILLA_SCENES = path.join(ROOT, 'scripts/data/vanilla_scene_keys.json');
const VANILLA_WORLD = path.join(ROOT, 'scripts/data/vanilla_world.json');

// "<Dir>" -> reason. Hack content on a map the graph cannot reach. Empty at C424.
const W1_ALLOWLIST = {};
// "<Dir> x,y" -> reason. Hack warp_events on a tile that cannot fire (arrival points only). Empty at C424.
const W2_ALLOWLIST = {};

const SCRIPT_ONLY = [
  { dir: 'CaveOfOrigin_UnusedRubySapphireMap3', why: 'C424 B1F hole (setholewarp): Ho-Oh, then Birch\'s Primal Stirring' },
  { dir: 'NavelRock_Harbor', why: 'Lilycove harbor ferry (warp in LilycoveCity_Harbor/scripts.inc)' },
  { dir: 'BirthIsland_Harbor', why: 'Lilycove harbor ferry' },
  { dir: 'FarawayIsland_Entrance', why: 'Lilycove harbor ferry' },
  { dir: 'SSTidalCorridor', why: 'S.S. Tidal boarding (SlateportCity_Harbor/scripts.inc)' },
  { dir: 'SeafloorCavern_Entrance', why: 'dive (setdivewarp in Underwater_SeafloorCavern)' },
  { dir: 'MarineCave_Entrance', why: 'dive (setdivewarp in Underwater_MarineCave)' },
  { dir: 'BattleFrontier_BattleTowerElevator', why: 'Battle Tower lobby script warp' },
  { dir: 'ContestHallCool', why: 'contest lobby setwarp' },
];

// C424 first real run: 1662 edges, 487 of 518 maps reached, 177 hack items on 61 maps, 1313 warps.
// Floors at about 80%.
const MIN_EDGES = 1329;
const MIN_REACHED = 389;
const MIN_HACK_ITEMS = 141;
const MIN_WARPS = 1050;

// maps: [{dir, id, json}]; vanilla: {scenes: Set, objects: Set, maps: Set} -> Map<dir, [desc]>
function hackContent(maps, vanilla) {
  const out = new Map();
  for (const m of maps) {
    const items = [];
    const newMap = !vanilla.maps.has(m.dir);
    for (const ev of m.json.coord_events || []) {
      if (ev.type !== 'trigger') continue;
      if (newMap || !vanilla.scenes.has(coordKey(m.dir, ev))) items.push(`coord trigger ${ev.x},${ev.y} ${ev.script}`);
    }
    for (const [i, o] of (m.json.object_events || []).entries()) {
      if (!o.script || o.script === '0x0') continue;
      if (newMap || !vanilla.objects.has(`${m.dir} ${o.script}`)) items.push(`object ${o.local_id || `#${i + 1}`} ${o.script}`);
    }
    if (items.length) out.set(m.dir, items);
  }
  return out;
}

// -> { errors, orphans: [dir], used: Set }
function w1(graph, reach, hack, allow = W1_ALLOWLIST) {
  const errors = [];
  const orphans = [];
  const used = new Set();
  for (const m of graph.maps) {
    if (reach.has(m.id)) continue;
    const items = hack.get(m.dir);
    if (!items) { orphans.push(m.dir); continue; }
    if (allow[m.dir]) { used.add(m.dir); continue; }
    errors.push(`W1 ${m.dir}: hack content on a map no warp, connection or script reaches from ${wg.START}: ${items.slice(0, 3).join('; ')}${items.length > 3 ? ` (+${items.length - 3} more)` : ''}`);
  }
  for (const dir of Object.keys(allow)) if (!used.has(dir)) errors.push(`W1 stale allowlist entry ${dir}: reached now, or no hack content`);
  return { errors, orphans, used };
}

// rows: [{dir, why}] -> errors
function scriptOnly(graph, rows, start = wg.START) {
  const errors = [];
  const reach = wg.reachableFrom(graph, start);
  const noScripts = wg.reachableFrom(graph, start, { dropEdge: (e) => e.kind.startsWith('script') });
  for (const r of rows) {
    const m = graph.byDir.get(r.dir);
    if (!m) { errors.push(`W1 SCRIPT_ONLY ${r.dir}: no such map`); continue; }
    if (!reach.has(m.id)) errors.push(`W1 SCRIPT_ONLY ${r.dir} (${r.why}): not reached; its script warp edge is missing or no longer parsed`);
    else if (noScripts.has(m.id)) errors.push(`W1 SCRIPT_ONLY ${r.dir} (${r.why}): reached without any script edge (${wg.pathTo(noScripts, m.id).map(wg.fmtEdge).join(' | ')}); move it off SCRIPT_ONLY`);
  }
  return errors;
}

// info(dir, x, y) -> tileInfo -> { errors, exempt: {behavior: n}, checked, used }
function w2(maps, info, vanillaWarps, allow = W2_ALLOWLIST) {
  const errors = [];
  const exempt = {};
  const used = new Set();
  let checked = 0;
  for (const m of maps) {
    for (const [i, w] of (m.json.warp_events || []).entries()) {
      checked++;
      const t = info(m.dir, w.x, w.y);
      const behavior = t.error ? `error: ${t.error}` : t.behaviorName;
      if (!t.error && wg.WARP_BEHAVIORS.has(t.behaviorName)) continue;
      const key = `${m.dir} ${w.x},${w.y}`;
      if (allow[key]) { used.add(key); continue; }
      if (vanillaWarps.has(key)) { exempt[behavior.startsWith('error') ? 'out of bounds' : behavior] = (exempt[behavior.startsWith('error') ? 'out of bounds' : behavior] || 0) + 1; continue; }
      errors.push(`W2 ${key} warp ${i} -> ${w.dest_map}: tile ${behavior} cannot fire a warp (needs a door, ladder, stairs/arrow mat or other WARP_BEHAVIORS tile)`);
    }
  }
  for (const key of Object.keys(allow)) if (!used.has(key)) errors.push(`W2 stale allowlist entry ${key}: no such warp, or its tile fires now`);
  return { errors, exempt, checked, used };
}

function loadVanilla() {
  const vw = JSON.parse(fs.readFileSync(VANILLA_WORLD, 'utf8'));
  return {
    scenes: new Set(JSON.parse(fs.readFileSync(VANILLA_SCENES, 'utf8'))),
    objects: new Set(vw.objectScripts),
    maps: new Set(vw.maps),
    warps: new Set(vw.warps),
  };
}

function run(graph, vanilla, opts = {}) {
  const reach = wg.reachableFrom(graph, wg.START, opts);
  const hack = hackContent(graph.maps, vanilla);
  const a = w1(graph, reach, hack, opts.w1Allow);
  const b = w2(graph.maps, opts.info || mapReach.tileInfo, vanilla.warps, opts.w2Allow);
  const c = opts.scriptOnly === false ? [] : scriptOnly(graph, opts.scriptOnlyRows || SCRIPT_ONLY);
  return { reach, hack, w1: a, w2: b, errors: [...a.errors, ...c, ...b.errors] };
}

// ---- selftest ------------------------------------------------------------------------------

const map = (dir, id, extra = {}) => ({ dir, id, json: { id, warp_events: [], connections: [], coord_events: [], object_events: [], ...extra } });
const trigger = (x, y, script) => ({ type: 'trigger', x, y, elevation: 3, var: 'VAR_TEMP_1', var_value: '0', script });

function synthetic(maps, scripts = {}) {
  const edges = [];
  for (const m of maps) edges.push(...wg.mapEdges(m.dir, m.json, scripts[m.dir]));
  return wg.buildGraph(maps, edges);
}

function selftest() {
  const results = [];
  const expect = (name, errors, wantRule, wantDir) => {
    const hit = errors.some((e) => e.startsWith(wantRule) && (!wantDir || e.includes(wantDir)));
    results.push({ name, ok: wantRule ? hit : errors.length === 0, errors });
  };
  const vanilla = { scenes: new Set(), objects: new Set(['Town Town_EventScript_Mom']), maps: new Set(['Town', 'Route', 'Orphan', 'Harbor', 'Island', 'Ruin']), warps: new Set(['Route 1,1']) };
  const flat = () => ({ behaviorName: 'MB_LADDER', collision: 0, elevation: 3 }); // W1 cases: every warp tile fires
  const base = (opts) => ({ info: flat, scriptOnly: false, ...opts });

  const town = () => map('Town', 'MAP_LITTLEROOT_TOWN', { connections: [{ map: 'MAP_ROUTE', direction: 'up', offset: 0 }], object_events: [{ x: 1, y: 1, script: 'Town_EventScript_Mom' }] });
  const route = () => map('Route', 'MAP_ROUTE', { connections: [{ map: 'MAP_LITTLEROOT_TOWN', direction: 'down', offset: 0 }] });

  // clean: a vanilla orphan with no hack content is INFO only
  {
    const g = synthetic([town(), route(), map('Orphan', 'MAP_ORPHAN')]);
    const r = run(g, vanilla, base());
    expect('clean graph, vanilla orphan is INFO', r.errors);
    results.push({ name: 'orphan listed as INFO', ok: r.w1.orphans.includes('Orphan'), errors: r.w1.orphans });
  }
  // W1a: hack coord trigger on an orphan map
  {
    const g = synthetic([town(), route(), map('Ruin', 'MAP_RUIN', { coord_events: [trigger(4, 4, 'Ruin_EventScript_Scene')] })]);
    expect('W1a hack trigger on an orphan map', run(g, vanilla, base()).errors, 'W1 Ruin');
  }
  // W1a': hack object on an orphan, allowlisted -> passes; stale allowlist fails
  {
    const g = synthetic([town(), route(), map('Ruin', 'MAP_RUIN', { object_events: [{ x: 2, y: 2, script: 'Ruin_EventScript_Npc' }] })]);
    expect('W1 allowlisted orphan passes', run(g, vanilla, base({ w1Allow: { Ruin: 'test' } })).errors);
    expect('W1 stale allowlist fails', run(synthetic([town(), route()]), vanilla, base({ w1Allow: { Ruin: 'test' } })).errors, 'W1 stale');
  }
  // W1b: a script-only map; its only script warp removed -> unreachable -> W1 fails (and SCRIPT_ONLY fails)
  {
    const maps = () => [town(), route(), map('Harbor', 'MAP_HARBOR'), map('Island', 'MAP_ISLAND', { object_events: [{ x: 3, y: 3, script: 'Island_EventScript_Legend' }] })];
    const route2 = route();
    route2.json.warp_events = [{ x: 5, y: 5, dest_map: 'MAP_HARBOR', dest_warp_id: '0' }];
    const withFerry = synthetic([maps()[0], route2, maps()[2], maps()[3]], { Harbor: 'Harbor_EventScript_Ferry::\n\twarp MAP_ISLAND, 8, 4\n\tend\n' });
    const ok = run(withFerry, vanilla, base({ scriptOnly: true, scriptOnlyRows: [{ dir: 'Island', why: 'ferry' }] }));
    expect('W1b script-only map reached through its script warp', ok.errors);
    const noFerry = synthetic([maps()[0], route2, maps()[2], maps()[3]], { Harbor: 'Harbor_EventScript_Ferry::\n\t@ warp MAP_ISLAND, 8, 4\n\tend\n' });
    const bad = run(noFerry, vanilla, base({ scriptOnly: true, scriptOnlyRows: [{ dir: 'Island', why: 'ferry' }] }));
    expect('W1b script warp removed: hack map unreachable', bad.errors, 'W1 Island');
    expect('W1b script warp removed: SCRIPT_ONLY row fails', bad.errors, 'W1 SCRIPT_ONLY Island');
    const hole = synthetic([maps()[0], route2, maps()[2], maps()[3]], { Harbor: '\tsetholewarp MAP_ISLAND\n\twarphole MAP_UNDEFINED\n' });
    expect('setholewarp is an edge (warphole MAP_UNDEFINED is not)', run(hole, vanilla, base()).errors);
  }
  // W2: a hack warp_event on a plain floor tile fails; a ladder passes; vanilla and allowlisted are exempt
  {
    const tiles = { '2,2': 'MB_NORMAL', '3,3': 'MB_LADDER', '1,1': 'MB_NORMAL' };
    const info = (dir, x, y) => ({ behaviorName: tiles[`${x},${y}`] || 'MB_NORMAL', collision: 0, elevation: 3 });
    const r1 = route();
    r1.json.warp_events = [{ x: 2, y: 2, dest_map: 'MAP_LITTLEROOT_TOWN', dest_warp_id: '0' }];
    expect('W2 warp on a plain floor tile', run(synthetic([town(), r1]), vanilla, base({ info })).errors, 'W2 Route 2,2');
    const r2 = route();
    r2.json.warp_events = [{ x: 3, y: 3, dest_map: 'MAP_LITTLEROOT_TOWN', dest_warp_id: '0' }, { x: 1, y: 1, dest_map: 'MAP_LITTLEROOT_TOWN', dest_warp_id: '0' }];
    expect('W2 ladder fires, vanilla floor warp exempt', run(synthetic([town(), r2]), vanilla, base({ info })).errors);
    expect('W2 allowlisted floor warp passes', run(synthetic([town(), r1]), vanilla, base({ info, w2Allow: { 'Route 2,2': 'arrival only' } })).errors);
    expect('W2 stale allowlist fails', run(synthetic([town(), r2]), vanilla, base({ info, w2Allow: { 'Route 9,9': 'x' } })).errors, 'W2 stale');
  }
  // Real data, C424 regression: drop the B1F hole edge -> Ho-Oh's chamber is unreachable again -> W1 fails
  {
    const g = wg.loadGraph();
    const v = loadVanilla();
    const dropHole = (e) => e.to === 'MAP_CAVE_OF_ORIGIN_UNUSED_RUBY_SAPPHIRE_MAP3' && e.kind === 'script setholewarp';
    const holeEdges = g.edges.filter(dropHole);
    results.push({ name: 'real data has the C424 setholewarp edge', ok: holeEdges.length === 1 && holeEdges[0].from === 'MAP_CAVE_OF_ORIGIN_B1F', errors: holeEdges.map(wg.fmtEdge) });
    const r = run(g, v, { dropEdge: dropHole, info: () => ({ behaviorName: 'MB_LADDER' }), scriptOnly: false });
    expect('real data without the B1F hole: W1 fails on Map3 (the C423 bug)', r.errors, 'W1 CaveOfOrigin_UnusedRubySapphireMap3');
  }

  const failed = results.filter((r) => !r.ok);
  for (const f of failed) console.error(`selftest FAIL: ${f.name}\n  ${f.errors.join('\n  ') || '(no errors)'}`);
  if (failed.length) process.exit(1);
  console.log(`check_world_graph selftest OK (${results.length} cases)`);
}

function main() {
  const graph = wg.loadGraph();
  const vanilla = loadVanilla();
  const r = run(graph, vanilla);
  const errors = [...r.errors];
  const hackItems = [...r.hack.values()].reduce((n, l) => n + l.length, 0);
  if (graph.edges.length < MIN_EDGES) errors.push(`only ${graph.edges.length} edges (< ${MIN_EDGES}): an edge parser broke`);
  if (r.reach.size < MIN_REACHED) errors.push(`only ${r.reach.size} maps reached (< ${MIN_REACHED}): an edge parser broke`);
  if (hackItems < MIN_HACK_ITEMS) errors.push(`only ${hackItems} hack items (< ${MIN_HACK_ITEMS}): the vanilla match broke`);
  if (r.w2.checked < MIN_WARPS) errors.push(`only ${r.w2.checked} warp_events checked (< ${MIN_WARPS})`);
  if (process.argv.includes('--info')) {
    console.log(`INFO vanilla orphans (unreached, no hack content): ${r.w1.orphans.join(' ')}`);
    console.log(`INFO W2 vanilla warps on non-warp tiles: ${JSON.stringify(r.w2.exempt)}`);
  }
  if (errors.length) {
    for (const e of errors) console.error(e);
    console.error(`check_world_graph: ${errors.length} failure(s)`);
    process.exit(1);
  }
  const exempt = Object.values(r.w2.exempt).reduce((a, b) => a + b, 0);
  console.log(`check_world_graph OK: ${graph.maps.length} maps, ${graph.edges.length} edges, ${r.reach.size} reached from ${wg.START}; W1 ${hackItems} hack items on ${r.hack.size} maps all reached, ${SCRIPT_ONLY.length} script-only maps, ${r.w1.orphans.length} vanilla orphans (INFO); W2 ${r.w2.checked} warps, ${exempt} vanilla exempt (INFO, --info)`);
}

if (require.main === module) {
  if (process.argv.includes('--selftest')) selftest();
  else main();
}

module.exports = { hackContent, w1, w2, scriptOnly, run, loadVanilla, SCRIPT_ONLY };
