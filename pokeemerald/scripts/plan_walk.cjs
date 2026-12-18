#!/usr/bin/env node
'use strict';
// Static path helper for playtest `walk` steps (C434, tech-debt 433b): plans from map.json + map.bin only; the harness's object wait in walkOneTile (C434) is the runtime backstop when a wanderer still steps in.
//
// Usage: node scripts/plan_walk.cjs <MapDir> <fromX>,<fromY> <toX>,<toY> [--avoid x,y ...] [--allow x,y ...]
//          [--hide FLAG_X ...] [--var VAR_X=n ...] [--beaten x,y ...]
//   e.g. node scripts/plan_walk.cjs MossdeepCity 64,16 19,10
//
// BFS on foot over lib/map_reach.cjs tiles (collision, water, ledges), tracking the player's elevation
// through bridges as the game does (map_reach's pair rule is looser).
// Blocked: every object_event start tile (flagged or not: worst case all present) and, for each
// object that moves (MOVEMENT_TYPE_WANDER_*, WALK_UP_AND_DOWN-style walkers, WALK_SEQUENCE_*), the whole
// box x±movement_range_x, y±movement_range_y, and every coord_event trigger tile (a scene on the way would
// fire mid-walk; the goal tile may be one: walk onto it on purpose; --var NAME=V marks a trigger on NAME
// live only when its var_value is V, so a spent scene stops blocking), and every tile in a sighted
// trainer's line of sight (TRAINER_TYPE_NORMAL/BURIED: trainer_sight_or_berry_tree_id tiles along each
// direction its movement_type names, all four when it names none, stopped by an unstandable tile;
// --beaten x,y drops the sight of the trainer standing there). --avoid adds tiles; --allow frees one (e.g. a tile an
// object hidden by a flag stands on); --hide FLAG_X drops every object with that flag (set in the
// state you plan for, e.g. FLAG_HIDE_MOSSDEEP_CITY_TEAM_MAGMA after the Space Center). Warp tiles are entered, never walked through, so a door can be
// the goal. With the boxes no path → retries with start tiles only and prints a WARNING per box crossed.
//
// Output (stdout): a JSON array of steps in the playtest shape, run-length encoded:
//   [{ "walk": "down", "tiles": 10 }, { "walk": "left" }, ...]
// Exit 1 when there is no path at all.

const mr = require('./lib/map_reach.cjs');

const MOVING_RE = /^MOVEMENT_TYPE_(WANDER_|WALK_(UP_AND_DOWN|DOWN_AND_UP|LEFT_AND_RIGHT|RIGHT_AND_LEFT)|WALK_SEQUENCE_)/;
const DIRS = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];

const parseXY = (s) => {
  const m = /^(-?\d+),(-?\d+)$/.exec(s || '');
  if (!m) throw new Error(`plan_walk: expected x,y, got "${s}"`);
  return { x: Number(m[1]), y: Number(m[2]) };
};

// [{ obj, x0, x1, y0, y1 }] for every object that moves; pure over object_events.
function wanderBoxes(objects) {
  return objects.filter((o) => MOVING_RE.test(o.movement_type || '')).map((o) => {
    const rx = Number(o.movement_range_x) || 0, ry = Number(o.movement_range_y) || 0;
    return { obj: o, x0: o.x - rx, x1: o.x + rx, y0: o.y - ry, y1: o.y + ry };
  });
}

const DIR_WORDS = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };

// Tiles a sighted trainer sees from its start tile: [{x, y}], ...
function sightTiles(mapDir, o) {
  if (!/TRAINER_TYPE_(NORMAL|BURIED)/.test(o.trainer_type || '')) return [];
  const n = Number(o.trainer_sight_or_berry_tree_id) || 0;
  const named = (o.movement_type || '').replace(/^MOVEMENT_TYPE_/, '').split('_').filter((w) => w in DIR_WORDS);
  const dirs = named.length ? named.map((w) => DIR_WORDS[w]) : Object.values(DIR_WORDS);
  const out = [];
  for (const [dx, dy] of dirs) {
    for (let i = 1; i <= n; i++) {
      const x = o.x + dx * i, y = o.y + dy * i;
      if (!mr.standable(mr.tileInfo(mapDir, x, y))) break;
      out.push({ x, y });
    }
  }
  return out;
}

const inBox = (b, x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;

// The player's elevation after stepping from a tile of elevation prevTile onto one of curTile, as
// ObjectEventUpdateElevation (src/event_object_movement.c): a 15 (multi-level: bridges) tile on either
// side keeps it, so a player who walks under a bridge stays under it. Pure.
const nextElevation = (elev, prevTile, curTile) => (curTile === 15 || prevTile === 15 ? elev : curTile);
// IsElevationMismatchAt: a player at elevation 0 goes anywhere; tiles of 0 or 15 take anyone. Pure.
const elevationMismatch = (elev, tile) => elev !== 0 && tile !== 0 && tile !== 15 && tile !== elev;

// Shortest tile path from -> to as [{x, y}, ...] (from first), or null. BFS over (x, y, player elevation),
// so bridges (elevation 15) are crossed on top or passed under as in the game. Prefers fewer turns among
// equal-length paths by keeping the incoming direction first in the expansion order.
function bfsPath(mapDir, from, to, blocked) {
  const { map } = mr.loadMap(mapDir);
  const warps = new Set((map.warp_events || []).map((w) => `${w.x},${w.y}`));
  const key = (x, y) => `${x},${y}`;
  const goal = key(to.x, to.y);
  const startTile = mr.tileInfo(mapDir, from.x, from.y).elevation;
  const startElev = startTile === 15 ? 0 : startTile; // unknown on a bridge tile: be permissive
  const sKey = (x, y, e) => `${x},${y},${e}`;
  const prev = new Map([[sKey(from.x, from.y, startElev), null]]);
  const dirIn = new Map([[sKey(from.x, from.y, startElev), null]]);
  const queue = [[from.x, from.y, startElev]];
  for (let head = 0; head < queue.length; head++) {
    const [x, y, elev] = queue[head];
    const here = mr.tileInfo(mapDir, x, y);
    const last = dirIn.get(sKey(x, y, elev));
    const order = last ? [DIRS.find((d) => d[0] === last), ...DIRS.filter((d) => d[0] !== last)] : DIRS;
    for (const [name, dx, dy] of order) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      const next = mr.tileInfo(mapDir, nx, ny);
      if (next.error || elevationMismatch(elev, next.elevation)) continue;
      const ne = nextElevation(elev, here.elevation, next.elevation);
      const nk = sKey(nx, ny, ne);
      if (prev.has(nk)) continue;
      const isGoal = k === goal;
      if (warps.has(k) && !isGoal) continue; // a door on the way would warp us
      if (!isGoal && (!mr.standable(next) || blocked.has(k))) continue;
      if (isGoal && !warps.has(k) && !mr.standable(next)) continue;
      prev.set(nk, sKey(x, y, elev));
      dirIn.set(nk, name);
      if (isGoal) {
        const path = [];
        for (let c = nk; c; c = prev.get(c)) path.unshift(parseXY(c.split(',').slice(0, 2).join(',')));
        return path;
      }
      queue.push([nx, ny, ne]);
    }
  }
  return null;
}

// Tile path → run-length encoded playtest walk steps. Pure.
function toSteps(path) {
  const steps = [];
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x, dy = path[i].y - path[i - 1].y;
    const dir = DIRS.find((d) => d[1] === dx && d[2] === dy)[0];
    const last = steps[steps.length - 1];
    if (last && last.walk === dir) last.tiles = (last.tiles || 1) + 1;
    else steps.push({ walk: dir });
  }
  return steps;
}

function plan(mapDir, from, to, { avoid = [], allow = [], hide = [], vars = {}, beaten = [] } = {}) {
  const { map } = mr.loadMap(mapDir);
  const objects = (map.object_events || []).filter((o) => !hide.includes(o.flag));
  const allowed = new Set(allow.map((p) => `${p.x},${p.y}`));
  const starts = new Set(objects.map((o) => `${o.x},${o.y}`));
  for (const p of avoid) starts.add(`${p.x},${p.y}`);
  const beatenAt = new Set(beaten.map((p) => `${p.x},${p.y}`));
  for (const o of objects) if (!beatenAt.has(`${o.x},${o.y}`)) for (const t of sightTiles(mapDir, o)) starts.add(`${t.x},${t.y}`);
  for (const c of map.coord_events || []) if (c.type === 'trigger' && (!(c.var in vars) || String(vars[c.var]) === String(c.var_value))) starts.add(`${c.x},${c.y}`);
  const boxes = wanderBoxes(objects);
  const withBoxes = new Set(starts);
  for (const b of boxes) for (let x = b.x0; x <= b.x1; x++) for (let y = b.y0; y <= b.y1; y++) withBoxes.add(`${x},${y}`);
  for (const k of allowed) { withBoxes.delete(k); starts.delete(k); }
  withBoxes.delete(`${from.x},${from.y}`);
  withBoxes.delete(`${to.x},${to.y}`);
  starts.delete(`${to.x},${to.y}`);
  starts.delete(`${from.x},${from.y}`);
  let path = bfsPath(mapDir, from, to, withBoxes);
  const warnings = [];
  if (!path) {
    path = bfsPath(mapDir, from, to, starts);
    if (path) {
      for (const b of boxes) {
        const hit = path.find((p) => inBox(b, p.x, p.y));
        if (hit) warnings.push(`WARNING: path crosses the ${b.obj.graphics_id} (${b.obj.movement_type}) box ${b.x0}-${b.x1},${b.y0}-${b.y1} at ${hit.x},${hit.y}; the harness will wait for it`);
      }
    }
  }
  return { path, steps: path ? toSteps(path) : null, warnings };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const pos = [], avoid = [], allow = [], hide = [], vars = {}, beaten = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--avoid') avoid.push(parseXY(args[++i]));
    else if (args[i] === '--allow') allow.push(parseXY(args[++i]));
    else if (args[i] === '--hide') hide.push(args[++i]);
    else if (args[i] === '--beaten') beaten.push(parseXY(args[++i]));
    else if (args[i] === '--var') {
      const [name, value] = args[++i].split('=');
      vars[name] = value;
    }
    else pos.push(args[i]);
  }
  if (pos.length !== 3) {
    console.error('usage: node scripts/plan_walk.cjs <MapDir> <fromX>,<fromY> <toX>,<toY> [--avoid x,y ...] [--allow x,y ...] [--hide FLAG_X ...] [--var VAR_X=n ...] [--beaten x,y ...]');
    process.exit(2);
  }
  const { path, steps, warnings } = plan(pos[0], parseXY(pos[1]), parseXY(pos[2]), { avoid, allow, hide, vars, beaten });
  for (const w of warnings) console.error(w);
  if (!path) {
    console.error(`plan_walk: no path on ${pos[0]} from ${pos[1]} to ${pos[2]}`);
    process.exit(1);
  }
  console.error(`plan_walk: ${path.length - 1} steps`);
  console.log('[\n' + steps.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n]');
}

module.exports = { plan, toSteps, wanderBoxes, sightTiles, bfsPath, nextElevation, elevationMismatch };
