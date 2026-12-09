'use strict';

// Map-to-map reachability graph (C424, world_graph lint).
//
// C423 found Ho-Oh's chamber (CaveOfOrigin_UnusedRubySapphireMap3) had shipped in C115 with no
// way in: no warp, connection or script led there, so its scene was dead for 300 cycles. Per-tile
// lints (map_reach, the check_coord_triggers DEAD pass) cannot see that; this graph can.
//
// Nodes are map ids (MAP_X). An edge { from, to, kind, file, line } comes from:
//   warp      map.json warp_events dest_map (MAP_DYNAMIC skipped: its target is a setdynamicwarp edge)
//   connection map.json connections (up/down/left/right/dive/emerge), as listed on each map
//   script    a map's scripts.inc: warp, warpsilent, warpdoor, warphole MAP_x (not MAP_UNDEFINED),
//             warpteleport, warpspinenter, warpmossdeepgym, warpwhitefade, setwarp, setdynamicwarp,
//             setdivewarp, setescapewarp, setholewarp MAP_x. A map's own scripts.inc is taken to run
//             on that map (vanilla shares a few labels across maps; this over-reports, never under).
//   global    the same commands in shared scripts (data/scripts/*.inc, data/event_scripts.s) and
//             fly / whiteout spots (src/data/heal_locations.json): from '*', usable from any map
//             once the BFS has reached one.
// Map files are read with check_object_tiles readMapJson, the reader map_reach uses.
//
//   loadGraph()                         -> { maps: [{dir, id, json}], byId, byDir, edges }
//   reachableFrom(graph, start, opts)   -> Map<id, edge|null>   (BFS; the edge that first reached each map)
//       opts.dropEdge(edge) -> true to ignore an edge (selftest: "remove the C424 hole")
//   pathTo(reach, id)                   -> [edge, ...] from the start to id (provenance of a reach)
//   WARP_BEHAVIORS                      -> Set of MB_ names a warp_event can fire from (see below)
//
// WARP_BEHAVIORS is the engine's set, src/field_control_avatar.c: IsWarpMetatileBehavior (step-on
// and door warps: TryStartWarpEventScript, TryDoorWarp) plus IsArrowWarpMetatileBehavior (TryArrowWarp,
// a press toward the mat), with each MetatileBehavior_Is* expanded from src/metatile_behavior.c.

const fs = require('fs');
const path = require('path');
const cot = require('../check_object_tiles.cjs');

const ROOT = path.join(__dirname, '..', '..');
const SHARED_SCRIPTS = [path.join(ROOT, 'data/event_scripts.s')].concat(
  fs.readdirSync(path.join(ROOT, 'data/scripts')).filter((f) => f.endsWith('.inc')).sort().map((f) => path.join(ROOT, 'data/scripts', f)),
);
const HEAL_LOCATIONS = path.join(ROOT, 'src/data/heal_locations.json');

const START = 'MAP_LITTLEROOT_TOWN';
const GLOBAL = '*';

const WARP_CMDS = ['warp', 'warpsilent', 'warpdoor', 'warphole', 'warpteleport', 'warpspinenter', 'warpmossdeepgym',
  'warpwhitefade', 'setwarp', 'setdynamicwarp', 'setdivewarp', 'setescapewarp', 'setholewarp'];
const WARP_CMD_RE = new RegExp(`^\\s*(${WARP_CMDS.join('|')})\\s+(MAP_\\w+)`);
const NOT_A_MAP = new Set(['MAP_UNDEFINED', 'MAP_DYNAMIC']);

const WARP_BEHAVIORS = new Set([
  // IsWarpMetatileBehavior
  'MB_ANIMATED_DOOR', // IsWarpDoor
  'MB_LADDER', // IsLadder
  'MB_UP_ESCALATOR', 'MB_DOWN_ESCALATOR', // IsEscalator
  'MB_NON_ANIMATED_DOOR', 'MB_WATER_DOOR', 'MB_DEEP_SOUTH_WARP', // IsNonAnimDoor
  'MB_LAVARIDGE_GYM_B1F_WARP', 'MB_LAVARIDGE_GYM_1F_WARP', 'MB_AQUA_HIDEOUT_WARP',
  'MB_MT_PYRE_HOLE', 'MB_MOSSDEEP_GYM_WARP', 'MB_BRIDGE_OVER_OCEAN', // IsUnionRoomWarp
  // IsArrowWarpMetatileBehavior
  'MB_NORTH_ARROW_WARP', 'MB_STAIRS_OUTSIDE_ABANDONED_SHIP',
  'MB_SOUTH_ARROW_WARP', 'MB_WATER_SOUTH_ARROW_WARP', 'MB_SHOAL_CAVE_ENTRANCE',
  'MB_WEST_ARROW_WARP', 'MB_EAST_ARROW_WARP',
]);

// Script-warp edges of one file's text. from: a map id or GLOBAL.
function scriptEdges(text, from, file) {
  const edges = [];
  text.split('\n').forEach((line, i) => {
    const m = WARP_CMD_RE.exec(line.replace(/@.*$/, ''));
    if (m && !NOT_A_MAP.has(m[2])) edges.push({ from, to: m[2], kind: `script ${m[1]}`, file, line: i + 1 });
  });
  return edges;
}

// Edges of one map's json (+ scripts text). Pure, for selftests.
function mapEdges(dir, json, scriptsText) {
  const file = `data/maps/${dir}/map.json`;
  const edges = [];
  for (const [i, w] of (json.warp_events || []).entries()) {
    if (!NOT_A_MAP.has(w.dest_map)) edges.push({ from: json.id, to: w.dest_map, kind: `warp ${i} (${w.x},${w.y})`, file });
  }
  for (const c of json.connections || []) edges.push({ from: json.id, to: c.map, kind: `connection ${c.direction}`, file });
  if (scriptsText !== undefined) edges.push(...scriptEdges(scriptsText, json.id, `data/maps/${dir}/scripts.inc`));
  return edges;
}

function loadGraph() {
  const maps = [];
  const edges = [];
  for (const dir of fs.readdirSync(cot.MAPS_DIR).sort()) {
    const json = cot.readMapJson(dir);
    if (!json) continue;
    const sp = path.join(cot.MAPS_DIR, dir, 'scripts.inc');
    const scripts = fs.existsSync(sp) ? fs.readFileSync(sp, 'utf8') : undefined;
    maps.push({ dir, id: json.id, json, scripts });
    edges.push(...mapEdges(dir, json, scripts));
  }
  for (const f of SHARED_SCRIPTS) edges.push(...scriptEdges(fs.readFileSync(f, 'utf8'), GLOBAL, path.relative(ROOT, f)));
  for (const h of JSON.parse(fs.readFileSync(HEAL_LOCATIONS, 'utf8')).heal_locations || []) {
    edges.push({ from: GLOBAL, to: h.map, kind: `heal location ${h.id}`, file: 'src/data/heal_locations.json' });
  }
  edges.push(...cEdges(maps));
  return buildGraph(maps, edges);
}

// C warps (global): `SetWarpDestination*(MAP_GROUP(MAP_X), ...` lines in src/*.c (new_game.c's truck,
// the cable car), and group-wide ones where the map number is computed at runtime (C_GROUP_WARPS:
// the line must still be in the file, every map whose id starts with the prefix gets an edge).
// src/playtest.c (the harness boot) is skipped: it is not a way into a map for a player.
const C_WARP_RE = /SetWarpDestination\w*\(\s*MAP_GROUP\((MAP_\w+)\),\s*MAP_NUM\(\1\)/;
const C_GROUP_WARPS = [
  { file: 'src/secret_base.c', needle: 'SetWarpDestinationToMapWarp(MAP_GROUP(MAP_SECRET_BASE_RED_CAVE1), GET_BASE_MAP_NUM', prefix: 'MAP_SECRET_BASE_', kind: 'C secret base entrance (map number per base)' },
];
function cEdges(maps) {
  const edges = [];
  const srcDir = path.join(ROOT, 'src');
  for (const f of fs.readdirSync(srcDir).filter((n) => n.endsWith('.c') && n !== 'playtest.c').sort()) {
    fs.readFileSync(path.join(srcDir, f), 'utf8').split('\n').forEach((line, i) => {
      const m = C_WARP_RE.exec(line);
      if (m) edges.push({ from: GLOBAL, to: m[1], kind: 'C SetWarpDestination', file: `src/${f}`, line: i + 1 });
    });
  }
  for (const g of C_GROUP_WARPS) {
    if (!fs.readFileSync(path.join(ROOT, g.file), 'utf8').includes(g.needle)) throw new Error(`world_graph: ${g.file} no longer has "${g.needle}"; update C_GROUP_WARPS`);
    for (const m of maps) if (m.id.startsWith(g.prefix)) edges.push({ from: GLOBAL, to: m.id, kind: g.kind, file: g.file });
  }
  return edges;
}

function buildGraph(maps, edges) {
  const byId = new Map(maps.map((m) => [m.id, m]));
  const byDir = new Map(maps.map((m) => [m.dir, m]));
  return { maps, byId, byDir, edges };
}

function reachableFrom(graph, start = START, opts = {}) {
  const keep = (e) => !(opts.dropEdge && opts.dropEdge(e));
  const out = new Map();
  for (const e of graph.edges) {
    if (!keep(e)) continue;
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from).push(e);
  }
  const reach = new Map([[start, null]]);
  const queue = [start];
  for (const e of out.get(GLOBAL) || []) { // global edges open as soon as the start map is reached
    if (!reach.has(e.to)) { reach.set(e.to, e); queue.push(e.to); }
  }
  for (let head = 0; head < queue.length; head++) {
    for (const e of out.get(queue[head]) || []) {
      if (reach.has(e.to)) continue;
      reach.set(e.to, e);
      queue.push(e.to);
    }
  }
  return reach;
}

function pathTo(reach, id) {
  const chain = [];
  for (let e = reach.get(id); e; e = e.from === GLOBAL ? null : reach.get(e.from)) chain.unshift(e);
  return chain;
}

const fmtEdge = (e) => `${e.from} -> ${e.to} (${e.kind}, ${e.file}${e.line ? `:${e.line}` : ''})`;

module.exports = { loadGraph, buildGraph, mapEdges, scriptEdges, reachableFrom, pathTo, fmtEdge, WARP_BEHAVIORS, START, GLOBAL };
