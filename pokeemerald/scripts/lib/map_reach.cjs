'use strict';

// On-foot map reachability (C416, starts tech-debt 354-357).
//
// Pure functions over map.json + map.bin, read through check_object_tiles.cjs
// (tileAt, layouts, tileset attributes, behaviour names), so every lint that asks
// "can the player walk there / talk to that NPC" reads tiles the same way.
//
//   tileInfo(mapDir, x, y)            -> { collision, elevation, behaviorName, metatile } or { error }
//   bfsReachable(mapDir, starts, opts) -> Map<'x,y', steps>  (on foot, from [{x, y}, ...])
//   talkableOnFoot(mapDir, obj, reach) -> true when the player can stand next to obj and press A
//   tileClass(mapDir, x, y)           -> 'error' | 'collision' | 'water' | 'ledge' | 'walkable' (C423;
//                                        checked in that order, shared by check_object_reach R2 and
//                                        the check_coord_triggers DEAD pass; classOf(tileInfo) is the pure core)
//
// On-foot rules (conservative; a lint built on this may under-report reach, never over-report):
//   - next tile in bounds, collision 0, not water (isWater), not a MB_JUMP_* ledge;
//   - not the start tile of ANY object_event, flagged or not (worst case: all present);
//   - elevations compatible: a == b, or either is 0 or 15 (tile-pair rule);
//   - a warp_event tile is recorded as reached (doors are collision 1 and are entered
//     by pressing into them, TryDoorWarp) but never expanded from.
// A start tile that is not standable (wall, water, ledge) is dropped, so an
// unstandable `from` gives an empty map.
// opts.objectsOverride replaces map.json object_events (selftest planted cases).

const cot = require('../check_object_tiles.cjs');

const WATER_RE = /_WATER|WATERFALL|WARD_CURRENT/; // C423: the 4 MB_*WARD_CURRENT tiles are surf-only too
const WATER_EXEMPT = new Set(['MB_SHALLOW_WATER', 'MB_PUDDLE']);
const isWater = (name) => !!name && WATER_RE.test(name) && !WATER_EXEMPT.has(name);
const isLedge = (name) => !!name && /^MB_JUMP_/.test(name);
const elevationsCompatible = (a, b) => a === b || a === 0 || b === 0 || a === 15 || b === 15;

const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

let ctx = null;
function context() {
  if (!ctx) ctx = { behaviorNames: cot.loadBehaviorNames(), tilesetToBin: cot.loadTilesetAttrPaths(),
    layouts: cot.loadLayouts(), maps: {} };
  return ctx;
}

// { map, layout } or throws.
function loadMap(mapDir) {
  const c = context();
  if (!(mapDir in c.maps)) {
    const map = cot.readMapJson(mapDir);
    if (!map) throw new Error(`map_reach: no data/maps/${mapDir}/map.json`);
    const layout = c.layouts[map.layout];
    if (!layout) throw new Error(`map_reach: ${mapDir}: no layout ${map.layout}`);
    c.maps[mapDir] = { map, layout };
  }
  return c.maps[mapDir];
}

function tileInfo(mapDir, x, y) {
  const { layout } = loadMap(mapDir);
  const c = context();
  const t = cot.tileAt(layout, c.tilesetToBin, x, y);
  if (t.error) return { error: t.error };
  const behaviorName = c.behaviorNames[t.behavior] || `0x${t.behavior.toString(16)}`;
  return { collision: t.collision, elevation: t.elevation, behaviorName, metatile: t.metatile };
}

// One word for what a tile is to a player on foot. Order matters: a collision tile with a
// water behaviour is 'collision'; MB_SHALLOW_WATER / MB_PUDDLE are 'walkable' (isWater).
// classOf(t) is the same on a tileInfo result (pure; selftests pass synthetic tiles).
function classOf(t) {
  if (t.error) return 'error';
  if (t.collision !== 0) return 'collision';
  if (isWater(t.behaviorName)) return 'water';
  if (isLedge(t.behaviorName)) return 'ledge';
  return 'walkable';
}
const tileClass = (mapDir, x, y) => classOf(tileInfo(mapDir, x, y));

const standable = (t) => !t.error && t.collision === 0 && !isWater(t.behaviorName) && !isLedge(t.behaviorName);

function bfsReachable(mapDir, starts, opts = {}) {
  const { map } = loadMap(mapDir);
  const objects = opts.objectsOverride || map.object_events || [];
  const blocked = new Set(objects.map((o) => `${o.x},${o.y}`));
  const warps = new Set((map.warp_events || []).map((w) => `${w.x},${w.y}`));
  const reach = new Map();
  const queue = [];
  for (const s of starts) {
    const key = `${s.x},${s.y}`;
    if (reach.has(key) || !standable(tileInfo(mapDir, s.x, s.y))) continue;
    reach.set(key, 0);
    queue.push([s.x, s.y]);
  }
  for (let head = 0; head < queue.length; head++) {
    const [x, y] = queue[head];
    const here = tileInfo(mapDir, x, y);
    const steps = reach.get(`${x},${y}`);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      const key = `${nx},${ny}`;
      if (reach.has(key)) continue;
      const next = tileInfo(mapDir, nx, ny);
      if (next.error || !elevationsCompatible(here.elevation, next.elevation)) continue;
      if (warps.has(key)) {
        reach.set(key, steps + 1); // entered, not walked through
        continue;
      }
      if (!standable(next) || blocked.has(key)) continue;
      reach.set(key, steps + 1);
      queue.push([nx, ny]);
    }
  }
  return reach;
}

// The 4-neighbour the player stands on to talk to obj, or null. A counter
// (MB_COUNTER) between them is talked across, as in the game.
function talkSpot(mapDir, obj, reach) {
  const objElev = Number(obj.elevation) || 0;
  for (const [dx, dy] of DIRS) {
    for (const dist of [1, 2]) {
      const nx = obj.x + dx * dist, ny = obj.y + dy * dist;
      if (dist === 2) {
        const between = tileInfo(mapDir, obj.x + dx, obj.y + dy);
        if (between.error || between.behaviorName !== 'MB_COUNTER') continue;
      }
      if (!reach.has(`${nx},${ny}`)) continue;
      const t = tileInfo(mapDir, nx, ny);
      if (!t.error && elevationsCompatible(t.elevation, objElev)) return { x: nx, y: ny };
    }
  }
  return null;
}

const talkableOnFoot = (mapDir, obj, reach) => talkSpot(mapDir, obj, reach) !== null;

module.exports = { tileInfo, tileClass, classOf, bfsReachable, talkableOnFoot, talkSpot, isWater, isLedge, elevationsCompatible, loadMap, standable };
