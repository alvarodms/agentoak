#!/usr/bin/env node
'use strict';

// On-foot NPC reach guard (C416, starts tech-debt 354-357).
//
// C415 shipped Pacifidlog's raft elder and found two older elders (TideElder,
// CorsolaElder) standing on open ocean, unreachable on foot since they were added.
// check_object_tiles only reads object start tiles on maps with a literal script
// destination, so nothing caught them. This lint walks the map instead, using
// scripts/lib/map_reach.cjs (bfsReachable / talkableOnFoot, on-foot rules there).
//
// R1 (REQUIRED rows): for each { map, from, why }, BFS on foot from `from`. Fails
//    when `from` is not standable, when a warp_event tile is not reached, or when an
//    object with a script (not "0x0") cannot be talked to from a reached tile.
// R2 (all maps): fails for every object_event whose elevation is not 0, 1 or 15 and
//    whose start tile is map_reach tileClass 'water' (C423; was isWater) or tile elevation 1
//    (an NPC standing on the sea). Genuine vanilla cases go in ALLOWLIST; Agent Oak
//    NPCs awaiting a fix go in KNOWN_ISSUES (warning only). A stale entry in either fails.
// Records floor: fails when R2 checked fewer than MIN_OBJECTS objects (parser broke).
//
// Usage: node scripts/check_object_reach.cjs [--selftest]
//   (run by `make check_object_reach`, part of `make check_all`)

const fs = require('fs');
const path = require('path');
const cot = require('./check_object_tiles.cjs');
const reach = require('./lib/map_reach.cjs');

// Pacifidlog fly landing, HEAL_LOCATION_PACIFIDLOG_TOWN in src/data/heal_locations.json.
const PACIFIDLOG_LANDING = { x: 8, y: 16 };

const REQUIRED = [
  { map: 'PacifidlogTown', from: PACIFIDLOG_LANDING, why: 'C416: every raft NPC and door reachable on foot from the fly landing' },
];

// First real run (C416) checked 2897 objects; floor at 80%.
const MIN_OBJECTS = 2317;

// Genuine vanilla exceptions, 'Map:x,y': 'reason'.
const STOLEN_SUB = 'vanilla: invisible stolen-submarine trigger objects on the seafloor';
const ALLOWLIST = {
  'DewfordTown_Gym:12,25': 'vanilla: Battle Girl Laura template elevation 3 on the dark gym floor (elevation 1 tiles)',
  'Route109:12,36': 'vanilla: Swimmer David template elevation 3 in the sea (trainer sight works on any elevation)',
  'Route130:52,9': 'vanilla: Mirage Island berry tree, hidden while the island is under water',
  'SeafloorCavern_Room9:17,38': 'vanilla: Kyogre (awake and asleep) in the cavern pool',
  'Underwater_SeafloorCavern:5,4': STOLEN_SUB,
  'Underwater_SeafloorCavern:6,4': STOLEN_SUB,
  'Underwater_SeafloorCavern:7,4': STOLEN_SUB,
  'Underwater_SeafloorCavern:8,4': STOLEN_SUB,
};

// NOT vanilla: Agent Oak NPCs on water, awaiting a move (warning only).
// Remove an entry once the NPC is moved (a stale entry fails).
// Empty since C423 (Route110 twin Mia -> 17,75 e4 on the cycling-road bridge, birdwatcher -> 11,73).
const KNOWN_ISSUES = {};

const objName = (o, i) => o.local_id || `#${i + 1} ${o.graphics_id} ${o.script}`;

function mapDirs() {
  return fs.readdirSync(cot.MAPS_DIR)
    .filter((d) => fs.existsSync(path.join(cot.MAPS_DIR, d, 'map.json')))
    .sort();
}

// R1 for one row. Returns a list of error strings.
function checkRequired(row, opts = {}) {
  const errors = [];
  const where = `R1 ${row.map} from ${row.from.x},${row.from.y}`;
  const { map } = reach.loadMap(row.map);
  const r = reach.bfsReachable(row.map, [row.from], opts);
  if (!r.has(`${row.from.x},${row.from.y}`)) {
    const t = reach.tileInfo(row.map, row.from.x, row.from.y);
    return [`${where}: start tile is not standable (${t.error || `c${t.collision} e${t.elevation} ${t.behaviorName}`})`];
  }
  for (const w of map.warp_events || [])
    if (!r.has(`${w.x},${w.y}`)) errors.push(`${where}: warp ${w.x},${w.y} -> ${w.dest_map} not reachable on foot`);
  (opts.objectsOverride || map.object_events || []).forEach((o, i) => {
    if (String(o.script) === '0x0') return;
    if (!reach.talkableOnFoot(row.map, o, r))
      errors.push(`${where}: ${objName(o, i)} at ${o.x},${o.y} not talkable on foot (no reached neighbour at a matching elevation)`);
  });
  return errors;
}

// R2 for one map. Returns [{ key, msg }] for objects standing on the sea.
function waterObjects(mapDir, objects) {
  const out = [];
  objects.forEach((o, i) => {
    const elev = Number(o.elevation) || 0;
    if (elev === 0 || elev === 1 || elev === 15) return;
    const t = reach.tileInfo(mapDir, o.x, o.y);
    if (t.error) {
      out.push({ key: `${mapDir}:${o.x},${o.y}`, msg: `${objName(o, i)}: ${t.error}` });
      return;
    }
    // tileClass checks collision before water, but a c1 water tile is still the sea: the
    // Underwater_SeafloorCavern stolen-sub objects (ALLOWLIST) stand on c1 MB_DEEP_WATER (C423).
    const cls = reach.tileClass(mapDir, o.x, o.y);
    const sea = cls === 'water' || (cls === 'collision' && reach.isWater(t.behaviorName));
    if (sea || t.elevation === 1)
      out.push({ key: `${mapDir}:${o.x},${o.y}`,
        msg: `${objName(o, i)} (elevation ${elev}) stands on ${t.behaviorName} tile elevation ${t.elevation}` });
  });
  return out;
}

// ---- selftest ---------------------------------------------------------------

function selftest() {
  let passed = 0;
  const failures = [];
  const check = (name, ok) => (ok ? passed++ : failures.push(name));
  const pac = 'PacifidlogTown';
  const { map } = reach.loadMap(pac);

  const r = reach.bfsReachable(pac, [PACIFIDLOG_LANDING]);
  check('(a) Pacifidlog from the landing reaches a warp_event tile',
    (map.warp_events || []).some((w) => r.has(`${w.x},${w.y}`)));
  const raftElder = (map.object_events || []).find((o) => o.local_id === 'LOCALID_PACIFIDLOG_RAFT_ELDER');
  const spot = raftElder && reach.talkSpot(pac, raftElder, r);
  check('(b) raft elder (0,14) is talkable on foot from 1,14 or 0,13',
    !!raftElder && raftElder.x === 0 && raftElder.y === 14 && reach.talkableOnFoot(pac, raftElder, r) &&
    !!spot && ((spot.x === 1 && spot.y === 14) || (spot.x === 0 && spot.y === 13)));

  // MUST-FAIL (c): the C415 bug, elders back on their open-ocean tiles.
  const stranded = (map.object_events || []).map((o) => ({ ...o }));
  const planted = [{ x: 13, y: 19, script: 'PacifidlogTown_EventScript_TideElder' },
    { x: 6, y: 19, script: 'PacifidlogTown_EventScript_CorsolaElder' }];
  for (const p of planted) {
    const o = stranded.find((s) => s.script === p.script);
    if (o) Object.assign(o, { x: p.x, y: p.y, elevation: 3, graphics_id: 'OBJ_EVENT_GFX_OLD_MAN' });
    else stranded.push({ graphics_id: 'OBJ_EVENT_GFX_OLD_MAN', x: p.x, y: p.y, elevation: 3, script: p.script, flag: '0' });
  }
  const r1 = checkRequired({ map: pac, from: PACIFIDLOG_LANDING }, { objectsOverride: stranded });
  check('(c) MUST-FAIL R1 names both stranded elders (13,19 and 6,19)',
    planted.every((p) => r1.some((e) => e.includes(`at ${p.x},${p.y} not talkable`))));
  const r2 = waterObjects(pac, stranded).map((h) => h.key);
  check('(c) MUST-FAIL R2 flags both stranded elders',
    r2.includes(`${pac}:13,19`) && r2.includes(`${pac}:6,19`));

  // MUST-FAIL (d): a REQUIRED row starting in a wall is rejected.
  let wall = null;
  const { layout } = reach.loadMap(pac);
  for (let y = 0; y < layout.height && !wall; y++)
    for (let x = 0; x < layout.width && !wall; x++) {
      const t = reach.tileInfo(pac, x, y);
      if (!t.error && t.collision !== 0) wall = { x, y };
    }
  const wallRow = wall && checkRequired({ map: pac, from: wall });
  check('(d) MUST-FAIL a REQUIRED row from a wall tile is rejected',
    !!wallRow && wallRow.some((e) => e.includes('not standable')));

  check('(e) MUST-FAIL out-of-bounds start is rejected',
    checkRequired({ map: pac, from: { x: layout.width, y: 0 } }).some((e) => e.includes('not standable')));
  check('(f) ledges and ocean are not standable; shallow water is',
    !reach.standable({ collision: 0, elevation: 3, behaviorName: 'MB_JUMP_SOUTH' }) &&
    !reach.standable({ collision: 0, elevation: 3, behaviorName: 'MB_OCEAN_WATER' }) &&
    reach.standable({ collision: 0, elevation: 3, behaviorName: 'MB_SHALLOW_WATER' }));
  // (g) tileClass (C423), shared with the check_coord_triggers DEAD pass.
  check('(g) tileClass: Pacifidlog landing 8,16 is walkable', reach.tileClass(pac, PACIFIDLOG_LANDING.x, PACIFIDLOG_LANDING.y) === 'walkable');
  check('(g) tileClass: open ocean 13,19 (the C415 elder tile) is water', reach.tileClass(pac, 13, 19) === 'water');
  check('(g) tileClass: the house wall 8,14 above the door 8,15 is collision', reach.tileClass(pac, 8, 14) === 'collision');
  check('(g) tileClass: out of bounds is error', reach.tileClass(pac, layout.width, 0) === 'error');
  check('(g) tileClass: a Route132 westward current (25,8) is water, not walkable', reach.tileClass('Route132', 25, 8) === 'water');

  const total = passed + failures.length;
  for (const f of failures) console.error(`check_object_reach selftest FAILED: ${f}`);
  console.log(`check_object_reach selftest: ${passed}/${total} passed`);
  process.exit(failures.length ? 1 : 0);
}

// ---- main -----------------------------------------------------------------

function main() {
  const errors = [];
  const warnings = [];
  const used = new Set();

  for (const row of REQUIRED) {
    try {
      errors.push(...checkRequired(row));
    } catch (e) {
      errors.push(`R1 ${row.map}: ${e.message}`);
    }
  }

  const dirs = mapDirs();
  let objectCount = 0;
  for (const dir of dirs) {
    let map;
    try {
      map = reach.loadMap(dir).map;
    } catch (e) {
      errors.push(`R2 ${dir}: ${e.message}`);
      continue;
    }
    const objects = (map.object_events || []).filter((o) => !o.type || o.type === 'object');
    objectCount += objects.length;
    for (const hit of waterObjects(dir, objects)) {
      if (hit.key in ALLOWLIST) {
        used.add(hit.key);
      } else if (hit.key in KNOWN_ISSUES) {
        used.add(hit.key);
        warnings.push(`R2 ${hit.key} ${hit.msg} [known issue: ${KNOWN_ISSUES[hit.key]}]`);
      } else {
        errors.push(`R2 ${hit.key} ${hit.msg}`);
      }
    }
  }

  for (const [name, list] of [['ALLOWLIST', ALLOWLIST], ['KNOWN_ISSUES', KNOWN_ISSUES]])
    for (const key of Object.keys(list))
      if (!used.has(key)) errors.push(`${name} ${key}: stale, no object on water there`);
  if (objectCount < MIN_OBJECTS)
    errors.push(`only ${objectCount} objects checked (MIN_OBJECTS ${MIN_OBJECTS}; parser broke?)`);

  for (const w of warnings) console.warn(`WARNING: ${w}`);
  for (const e of errors) console.error(`ERROR: ${e}`);
  console.log(`check_object_reach: ${dirs.length} maps, ${objectCount} objects (R2), ` +
    `${REQUIRED.length} REQUIRED rows, ${errors.length} errors`);
  process.exit(errors.length ? 1 : 0);
}

module.exports = { checkRequired, waterObjects, REQUIRED, PACIFIDLOG_LANDING };

if (require.main === module) {
  if (process.argv.includes('--selftest')) selftest();
  else main();
}
