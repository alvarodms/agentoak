#!/usr/bin/env node
'use strict';

// Scene approach report (C445, starts tech-debt 443; NOT in check_all yet).
//
// Answers, before a scene is staged: from where can the player come up to this actor, and does a line
// of trigger tiles really catch every way in? C442 shipped the Route 117 Skitty with a trigger line that
// a walk round the west side avoided; seven passing playtests all came from the other side.
//
// Usage:
//   node scripts/check_scene_approach.cjs <MapDir> <actorX>,<actorY> [<actorX>,<actorY> ...] [--trigger x,y ...] [--hide FLAG_X ...] [--sight]
//   node scripts/check_scene_approach.cjs --selftest
//   e.g. node scripts/check_scene_approach.cjs Route121 27,8 26,8 --hide FLAG_HIDE_ROUTE_121_TEAM_AQUA_GRUNTS
//
// Entries: every standable tile on a connection edge, where the connected map touches it; every landing (elevation 3) beside water that joins
// a connection edge ("by surf"); every warp's own tile if standable, and the standable tiles beside it.
// The search (lib/map_reach.cjs bfsReachable) runs once per entry with every object_event start tile, the
// actor tiles and the trigger tiles blocked.
// Output: per actor, its 4 neighbours: standable or why not, grass or not, a trigger or not, and the entries
// it is reached from. With --trigger, each neighbour reached without crossing a trigger is a HOLE, printed
// with its shortest path. Exit 1 on a HOLE, 2 on bad usage, else 0.
// --sight (C452) adds, after that, a sightline report: will a player walking through the map see the actor at all?
// For each ordered pair of different entries it takes the shortest walk from one to the other (plan_walk bfsPath,
// objects and actors blocked, triggers walked over) and prints the first tile of the walk that has the actor on
// screen, how many tiles do, and how many of those come before the first trigger; or NEVER SEEN. It follows only
// one shortest walk per pair, and players wander: a guide, not proof. It never changes the exit code.
// A trigger on the walk's first tile counts as crossed, but in the game coming out of a door onto one does not fire it.
// Limits: on foot from the entry on (no Cut, no Surf mid-map); objects count as present (worst case) unless
// --hide names their flag, as in plan_walk.

const mr = require('./lib/map_reach.cjs');
const { loadGraph } = require('./lib/world_graph.cjs');
const { bfsPath, toSteps } = require('./plan_walk.cjs');

// The screen is 240x160 pixels, 15x10 tiles of 16, centred on the player's tile: 7 whole tiles to each side and 4
// whole tiles (plus half a tile) up and down. An actor inside these limits shows its whole tile.
const SIGHT_X = 7;
const SIGHT_Y = 4;
const inSight = (player, actor) => Math.abs(player.x - actor.x) <= SIGHT_X && Math.abs(player.y - actor.y) <= SIGHT_Y;

const DIRS = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
const key = (p) => `${p.x},${p.y}`;
const parseXY = (s) => {
  const m = /^(\d+),(\d+)$/.exec(s || '');
  if (!m) throw new Error(`check_scene_approach: expected x,y, got "${s}"`);
  return { x: Number(m[1]), y: Number(m[2]) };
};
const around = (p) => DIRS.map(([dir, dx, dy]) => ({ dir, x: p.x + dx, y: p.y + dy }));

// The part of the edge the connected map really touches, from its offset and size (C452: Route 121's bottom left
// corner used to count as an entry from Route 122, twenty tiles away).
let mapsById = null;
function touches(c) {
  mapsById = mapsById || loadGraph().byId;
  const other = mapsById.get(c.map);
  if (!other) return () => true;
  const { layout } = mr.loadMap(other.dir);
  const sideways = c.direction === 'left' || c.direction === 'right';
  const from = Number(c.offset), to = from + (sideways ? layout.height : layout.width);
  return (p) => (sideways ? p.y : p.x) >= from && (sideways ? p.y : p.x) < to;
}

function edgeTiles(layout, direction) {
  const { width: w, height: h } = layout;
  if (direction === 'left' || direction === 'right') return Array.from({ length: h }, (_, y) => ({ x: direction === 'left' ? 0 : w - 1, y }));
  if (direction === 'up' || direction === 'down') return Array.from({ length: w }, (_, x) => ({ x, y: direction === 'up' ? 0 : h - 1 }));
  return []; // dive / emerge
}

// Standable elevation-3 tiles beside the water that joins these edge tiles.
function landings(mapDir, edge) {
  const water = (p) => mr.tileClass(mapDir, p.x, p.y) === 'water';
  const queue = edge.filter(water);
  const seen = new Set(queue.map(key));
  const out = new Map();
  for (let i = 0; i < queue.length; i++) {
    for (const n of around(queue[i])) {
      if (water(n)) {
        if (!seen.has(key(n))) { seen.add(key(n)); queue.push(n); }
      } else {
        const t = mr.tileInfo(mapDir, n.x, n.y);
        if (mr.standable(t) && t.elevation === 3) out.set(key(n), { x: n.x, y: n.y });
      }
    }
  }
  return [...out.values()];
}

// [{ label, tiles: [{x, y}] }], entries with no usable tile dropped.
function collectEntries(mapDir) {
  const { map, layout } = mr.loadMap(mapDir);
  const stand = (p) => mr.standable(mr.tileInfo(mapDir, p.x, p.y));
  const entries = [];
  for (const c of map.connections || []) {
    const edge = edgeTiles(layout, c.direction).filter(touches(c));
    entries.push({ label: `${c.map} (${c.direction})`, tiles: edge.filter(stand) });
    entries.push({ label: `${c.map} (${c.direction}, by surf)`, tiles: landings(mapDir, edge) });
  }
  for (const w of map.warp_events || []) {
    entries.push({ label: `warp ${key(w)} ${w.dest_map}`, tiles: [{ x: w.x, y: w.y }, ...around(w)].filter(stand) });
  }
  return entries.filter((e) => e.tiles.length);
}

// { entries: [label], actors: [{ x, y, neighbours: [{ dir, x, y, why, grass, trigger, from: [label] }] }], holes: [...] }
function report(mapDir, actors, triggers = [], hide = []) {
  const { map } = mr.loadMap(mapDir);
  const objects = (map.object_events || []).filter((o) => !hide.includes(o.flag)).concat(actors, triggers);
  const blocked = new Set(objects.map(key));
  const trig = new Set(triggers.map(key));
  const entries = collectEntries(mapDir).map((e) => {
    const tiles = e.tiles.filter((t) => !blocked.has(key(t)));
    return { ...e, tiles, reach: mr.bfsReachable(mapDir, tiles, { objectsOverride: objects }) };
  });
  const holes = [];
  const out = actors.map((a) => ({ ...a, neighbours: around(a).map((n) => {
    const t = mr.tileInfo(mapDir, n.x, n.y);
    const cls = mr.classOf(t);
    const from = cls === 'walkable' ? entries.filter((e) => e.reach.has(key(n))) : [];
    if (triggers.length) {
      for (const e of from) {
        const paths = e.tiles.map((s) => bfsPath(mapDir, s, n, blocked)).filter(Boolean).sort((p, q) => p.length - q.length);
        holes.push({ actor: key(a), at: key(n), entry: e.label, path: paths[0] || null });
      }
    }
    return { dir: n.dir, x: n.x, y: n.y, why: cls, grass: /GRASS/.test(t.behaviorName || ''), trigger: trig.has(key(n)),
      occupied: blocked.has(key(n)) && !trig.has(key(n)), from: from.map((e) => e.label) };
  }) }));
  return { entries: entries.map((e) => e.label), actors: out, holes };
}

// The shortest walk [{x, y}, ...] from entry a to entry b, or null: to b's nearest tile that bfsPath can reach.
function walkBetween(mapDir, a, b, blocked, objects) {
  const reach = mr.bfsReachable(mapDir, a.tiles, { objectsOverride: objects });
  const goals = b.tiles.filter((t) => reach.has(key(t))).sort((p, q) => reach.get(key(p)) - reach.get(key(q)));
  for (const goal of goals) {
    const paths = a.tiles.map((s) => (key(s) === key(goal) ? [s] : bfsPath(mapDir, s, goal, blocked))).filter(Boolean);
    if (paths.length) return paths.sort((p, q) => p.length - q.length)[0];
  }
  return null;
}

// [{ actor, from, to, path, first, seen, before, trigger }], one per actor and ordered pair of entries with a walk
// between them. first: the first tile with the actor in sight (null: never seen). seen: how many tiles have him in
// sight. trigger: the first trigger tile on the walk (null: none). before: the seen tiles ahead of it.
function sightlines(mapDir, actors, triggers = [], hide = []) {
  const { map } = mr.loadMap(mapDir);
  const objects = (map.object_events || []).filter((o) => !hide.includes(o.flag)).concat(actors);
  const blocked = new Set(objects.map(key));
  const trig = new Set(triggers.map(key));
  const entries = collectEntries(mapDir).map((e) => ({ ...e, tiles: e.tiles.filter((t) => !blocked.has(key(t))) }));
  const out = [];
  for (const a of entries) {
    for (const b of entries) {
      if (a === b) continue;
      const path = walkBetween(mapDir, a, b, blocked, objects);
      if (!path) continue;
      const hit = path.findIndex((p) => trig.has(key(p)));
      for (const actor of actors) {
        const seen = path.filter((p) => inSight(p, actor));
        const before = (hit < 0 ? path : path.slice(0, hit)).filter((p) => inSight(p, actor));
        out.push({ actor: key(actor), from: a.label, to: b.label, path, first: seen.length ? key(seen[0]) : null,
          seen: seen.length, before: before.length, trigger: hit < 0 ? null : key(path[hit]) });
      }
    }
  }
  return out;
}

function printSight(rows, triggers) {
  for (const r of rows) {
    const walk = `SIGHT actor ${r.actor}: ${r.from} -> ${r.to} (${r.path.length - 1} steps)`;
    const when = !triggers.length ? '' : r.trigger ? `, ${r.before} of them before the trigger at ${r.trigger}` : ', no trigger on the way';
    console.log(r.first ? `${walk}: in sight from ${r.first}, for ${r.seen} tiles${when}` : `${walk}: NEVER SEEN`);
  }
}

function print(mapDir, r, triggers) {
  console.log(`${mapDir}: ${r.entries.length} entries: ${r.entries.join('; ')}`);
  for (const a of r.actors) {
    console.log(`actor ${key(a)}`);
    for (const n of a.neighbours) {
      const state = n.why !== 'walkable' ? `not standable (${n.why})` : n.occupied ? 'an object or another actor stands there' : n.trigger ? 'trigger' : 'standable';
      const from = n.from.length === r.entries.length ? 'all entries' : n.from.join('; ') || 'no entry';
      console.log(`  ${n.dir.padEnd(5)} ${key(n).padEnd(6)} ${state}${n.grass ? ', grass' : ''}${state === 'standable' ? `, reached from ${from}` : ''}`);
    }
  }
  for (const h of r.holes) {
    const steps = h.path ? toSteps(h.path).map((s) => `${s.walk} ${s.tiles || 1}`).join(', ') : 'path not found by plan_walk (elevations)';
    console.log(`HOLE actor ${h.actor}: ${h.at} is reached from ${h.entry} without a trigger${h.path ? ` (start ${key(h.path[0])}: ${steps})` : `: ${steps}`}`);
  }
  if (triggers.length && !r.holes.length) console.log(`OK: every way to the actor${r.actors.length > 1 ? 's' : ''} crosses a trigger`);
}

// Planted failure: Skitty by the Route 117 sign (50,12), guarded only on the side of the main road, as in
// C442. The exact C442 trigger list was not kept; this is its shape: a cut of the way in from Mauville plus
// the tiles on the road side. What C442 missed is the way round from the west, which ends on 50,13.
const T1 = Array.from({ length: 8 }, (_, i) => ({ x: 56, y: 6 + i }));
const ROAD_SIDE = ['50,11', '51,12'].map(parseXY);
const ALL_SIDES = ['50,11', '51,12', '50,13', '49,11', '51,11', '52,12', '51,13', '49,13', '48,12'].map(parseXY); // C443 T2

function selftest() {
  const fails = [];
  const expect = (ok, what) => { if (!ok) fails.push(what); };
  const skitty = [{ x: 50, y: 12 }];
  const c442 = report('Route117', skitty, [...T1, ...ROAD_SIDE]);
  const west = c442.holes.find((h) => h.at === '50,13' && h.entry === 'MAP_VERDANTURF_TOWN (left)');
  expect(west, 'C442 layout: the way round from the west must be a hole at 50,13');
  expect(west && west.path && !west.path.some((p) => [...T1, ...ROAD_SIDE].some((t) => key(t) === key(p))), 'C442 layout: the printed path must avoid every trigger');
  expect(!c442.holes.some((h) => /MAUVILLE/.test(h.entry)), 'C442 layout: the Mauville side is guarded by column 56');
  const c443 = report('Route117', skitty, [...T1, ...ALL_SIDES]);
  expect(c443.holes.length === 0, `C443 layout: no holes expected, got ${c443.holes.map((h) => h.at)}`);
  expect(report('Route117', skitty).holes.length === 0, 'no --trigger: nothing is called a hole');
  const grunts = 'FLAG_HIDE_ROUTE_121_TEAM_AQUA_GRUNTS';
  const pierSees = (hide) => report('Route121', [{ x: 26, y: 7 }], [], hide).actors[0].neighbours.some((n) => n.from.some((e) => /ROUTE122/.test(e)));
  expect(!pierSees([]) && pierSees([grunts]), 'Route121: --hide must take the Aqua grunts out of the way of the pier');
  const pier = collectEntries('Route121').find((e) => e.label === 'MAP_ROUTE122 (down, by surf)');
  expect(pier && pier.tiles.some((t) => t.y === 18), 'Route121: the Mt. Pyre pier must be a surf landing');
  expect(!collectEntries('Route121').some((e) => /ROUTE122 \(down\)$/.test(e.label)), 'Route121: the bottom left corner does not touch Route 122, so it is no entry from there');
  // C452: Norman beside the Petalburg Gym sign, with the triggers that shipped.
  const norman = [{ x: 16, y: 10 }];
  const line = ['13,8', '13,9', '13,10', '13,11', '13,12', '13,13', '13,14', '15,9', '15,10'].map(parseXY);
  const away = ['WALLY', 'WALLYS_DAD', 'WALLYS_MOM', 'SCOTT'].map((n) => `FLAG_HIDE_PETALBURG_CITY_${n}`);
  const sight = sightlines('PetalburgCity', norman, line, away);
  const pair = (from, to) => sight.find((r) => r.from.startsWith(from) && r.to.startsWith(to));
  const east = pair('warp 7,5', 'MAP_ROUTE102');
  expect(east && east.trigger && east.before >= 3, `Petalburg: Wally's house to Route 102 must see Norman for 3 tiles or more before the trigger, got ${east && `${east.before} (trigger ${east.trigger})`}`);
  const toWoods = pair('warp 7,5', 'MAP_ROUTE104');
  expect(toWoods && toWoods.first === null && toWoods.seen === 0, "Petalburg: Wally's house to Route 104 must never see Norman");
  if (fails.length) {
    for (const f of fails) console.error(`selftest FAIL: ${f}`);
    process.exit(1);
  }
  console.log('check_scene_approach selftest: 10 cases OK');
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--selftest') {
    selftest();
  } else {
    const actors = [], triggers = [], hide = [];
    let list = actors;
    let sight = false;
    try {
      for (const a of args.slice(1)) {
        if (a === '--sight') sight = true;
        else if (a === '--trigger') list = triggers;
        else if (a === '--hide') list = hide;
        else if (list === hide) hide.push(a);
        else list.push(parseXY(a));
      }
      if (!args[0] || !actors.length) throw new Error('usage: node scripts/check_scene_approach.cjs <MapDir> <x>,<y> [<x>,<y> ...] [--trigger x,y ...] [--hide FLAG_X ...] [--sight] | --selftest');
    } catch (e) {
      console.error(e.message);
      process.exit(2);
    }
    const r = report(args[0], actors, triggers, hide);
    print(args[0], r, triggers);
    if (sight) printSight(sightlines(args[0], actors, triggers, hide), triggers);
    process.exit(r.holes.length ? 1 : 0);
  }
}

module.exports = { report, collectEntries, sightlines };
