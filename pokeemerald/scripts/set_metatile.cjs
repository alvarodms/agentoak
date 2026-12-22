#!/usr/bin/env node
'use strict';

// Bake metatiles into a layout's map.bin (C441).
//
// Usage: node scripts/set_metatile.cjs <LAYOUT_ID | layout folder> <x>,<y> [<x>,<y> ...] <metatileId>
//                                      [--collision N] [--elevation N] [--dry-run]
//        node scripts/set_metatile.cjs --selftest
//
// The layout (id like LAYOUT_ROUTE112, or the folder name of its blockdata, like Route112) is
// looked up in data/layouts/layouts.json for width, height and blockdata_filepath. Each block is
// a little-endian u16 at byte (y*width + x)*2: bits 0-9 metatile id, 10-11 collision, 12-15
// elevation (include/global.fieldmap.h MAPGRID_*). Only the metatile id changes unless
// --collision / --elevation are given. One line per tile:
//   Route112 34,46: 0x3001 (mt 0x001 c0 e3) -> 0x3207 (mt 0x207 c0 e3)
// Use this for an ungated, permanent map change instead of an ON_LOAD setmetatile: a connection
// walk-in pastes the old map's saved view back over ON_LOAD tiles (src/fieldmap.c CameraMove ->
// MoveMapViewToBackup; check_coord_triggers W1).

const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LAYOUTS = path.join(ROOT, 'data/layouts/layouts.json');

const MT_MASK = 0x3ff;
const COLL_SHIFT = 10;
const ELEV_SHIFT = 12;

const decode = (v) => ({ mt: v & MT_MASK, c: (v >> COLL_SHIFT) & 3, e: (v >> ELEV_SHIFT) & 0xf });
const encode = (mt, c, e) => (mt & MT_MASK) | ((c & 3) << COLL_SHIFT) | ((e & 0xf) << ELEV_SHIFT);
const hex = (n, w) => `0x${n.toString(16).padStart(w, '0')}`;
const fmt = (v) => {
  const d = decode(v);
  return `${hex(v, 4)} (mt ${hex(d.mt, 3)} c${d.c} e${d.e})`;
};

function parseNum(s, what) {
  const n = /^0x[\da-f]+$/i.test(s) ? parseInt(s, 16) : /^\d+$/.test(s) ? Number(s) : NaN;
  if (!Number.isInteger(n)) throw new Error(`set_metatile: bad ${what} "${s}"`);
  return n;
}

// name: LAYOUT_ID, layout "name" (Route112_Layout) or blockdata folder (Route112)
function findLayout(name, layoutsPath = LAYOUTS) {
  const all = JSON.parse(fs.readFileSync(layoutsPath, 'utf8')).layouts.filter((l) => l && l.id);
  const hit = all.find((l) => l.id === name || l.name === name || path.basename(path.dirname(l.blockdata_filepath)) === name);
  if (!hit) throw new Error(`set_metatile: no layout "${name}" in ${path.relative(ROOT, layoutsPath)}`);
  return hit;
}

// layout: {width, height, blockdata_filepath, ...}; label: printed name; binPath: file to edit;
// tiles: [{x, y}]; opts: {metatile, collision?, elevation?, dryRun?} -> [line]
function apply(layout, label, binPath, tiles, opts) {
  if (!Number.isInteger(opts.metatile) || opts.metatile < 0 || opts.metatile > MT_MASK) throw new Error(`set_metatile: metatile id ${opts.metatile} is out of range (0..0x3FF)`);
  if (opts.collision !== undefined && (opts.collision < 0 || opts.collision > 3)) throw new Error(`set_metatile: --collision ${opts.collision} is out of range (0..3)`);
  if (opts.elevation !== undefined && (opts.elevation < 0 || opts.elevation > 15)) throw new Error(`set_metatile: --elevation ${opts.elevation} is out of range (0..15)`);
  const buf = fs.readFileSync(binPath);
  if (buf.length !== layout.width * layout.height * 2) throw new Error(`set_metatile: ${binPath} is ${buf.length} bytes, expected ${layout.width}x${layout.height}x2`);
  for (const t of tiles) {
    if (t.x < 0 || t.y < 0 || t.x >= layout.width || t.y >= layout.height) throw new Error(`set_metatile: ${t.x},${t.y} is outside ${label} (${layout.width}x${layout.height})`);
  }
  const lines = [];
  for (const t of tiles) {
    const off = (t.y * layout.width + t.x) * 2;
    const old = buf.readUInt16LE(off);
    const d = decode(old);
    const v = encode(opts.metatile, opts.collision ?? d.c, opts.elevation ?? d.e);
    buf.writeUInt16LE(v, off);
    lines.push(`${label} ${t.x},${t.y}: ${fmt(old)} -> ${fmt(v)}${opts.dryRun ? ' (dry run)' : ''} [byte ${off}]`);
  }
  if (!opts.dryRun) fs.writeFileSync(binPath, buf);
  return lines;
}

function parseArgs(argv) {
  const opts = { dryRun: false };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--collision') opts.collision = parseNum(argv[++i] || '', 'collision');
    else if (a === '--elevation') opts.elevation = parseNum(argv[++i] || '', 'elevation');
    else pos.push(a);
  }
  if (pos.length < 3) throw new Error('usage: node scripts/set_metatile.cjs <LAYOUT_ID|folder> <x>,<y> [<x>,<y> ...] <metatileId> [--collision N] [--elevation N] [--dry-run]');
  const layoutName = pos[0];
  opts.metatile = parseNum(pos[pos.length - 1], 'metatile id');
  const tiles = pos.slice(1, -1).map((s) => {
    const m = s.match(/^(\d+),(\d+)$/);
    if (!m) throw new Error(`set_metatile: bad coordinate "${s}" (want x,y)`);
    return { x: Number(m[1]), y: Number(m[2]) };
  });
  return { layoutName, tiles, opts };
}

function selftest() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'set_metatile-'));
  const fails = [];
  const check = (name, ok, detail = '') => { if (!ok) fails.push(`${name}${detail ? `: ${detail}` : ''}`); };
  try {
    // A temp copy of a real layout: Route112 (40x60), so findLayout and the byte math run on real data.
    const real = findLayout('LAYOUT_ROUTE112');
    const bin = path.join(dir, 'map.bin');
    fs.copyFileSync(path.join(ROOT, real.blockdata_filepath), bin);
    const before = fs.readFileSync(bin);
    check('findLayout by folder name', findLayout('Route112').id === 'LAYOUT_ROUTE112');
    check('findLayout by layout name', findLayout('Route112_Layout').id === 'LAYOUT_ROUTE112');

    // dry run writes nothing
    apply(real, 'T', bin, [{ x: 1, y: 2 }], { metatile: 0x123, dryRun: true });
    check('dry run leaves the file alone', fs.readFileSync(bin).equals(before));

    // write keeps c/e, changes only the id, at byte (y*w+x)*2
    const off = (2 * real.width + 1) * 2;
    const old = before.readUInt16LE(off);
    const lines = apply(real, 'T', bin, [{ x: 1, y: 2 }], { metatile: 0x123 });
    const now = fs.readFileSync(bin);
    const v = now.readUInt16LE(off);
    check('metatile id replaced', (v & MT_MASK) === 0x123, hex(v, 4));
    check('collision + elevation kept', (v & ~MT_MASK) === (old & ~MT_MASK), `${hex(old, 4)} -> ${hex(v, 4)}`);
    let diff = 0;
    for (let i = 0; i < now.length; i++) if (now[i] !== before[i]) diff++;
    check('only that block changed', diff <= 2 && diff >= 1, `${diff} bytes differ`);
    check('line format', lines[0].startsWith(`T 1,2: ${fmt(old)} -> ${fmt(v)}`), lines[0]);

    // overrides
    apply(real, 'T', bin, [{ x: 1, y: 2 }], { metatile: 0x3ff, collision: 1, elevation: 15 });
    check('--collision/--elevation override', fs.readFileSync(bin).readUInt16LE(off) === 0xf7ff, hex(fs.readFileSync(bin).readUInt16LE(off), 4));

    // round trip: restore the old value through the tool
    const d = decode(old);
    apply(real, 'T', bin, [{ x: 1, y: 2 }], { metatile: d.mt, collision: d.c, elevation: d.e });
    check('round trip restores the file', fs.readFileSync(bin).equals(before));

    // refusals
    const throws = (fn) => { try { fn(); return false; } catch (e) { return true; } };
    check('refuses x out of bounds', throws(() => apply(real, 'T', bin, [{ x: real.width, y: 0 }], { metatile: 1 })));
    check('refuses y out of bounds', throws(() => apply(real, 'T', bin, [{ x: 0, y: real.height }], { metatile: 1 })));
    check('refuses metatile > 0x3FF', throws(() => apply(real, 'T', bin, [{ x: 0, y: 0 }], { metatile: 0x400 })));
    check('nothing written by refusals', fs.readFileSync(bin).equals(before));
    check('refuses an unknown layout', throws(() => findLayout('LAYOUT_NO_SUCH_PLACE')));
    const p = parseArgs(['LAYOUT_ROUTE112', '34,46', '35,46', '0x207', '--dry-run', '--elevation', '3']);
    check('parseArgs', p.tiles.length === 2 && p.opts.metatile === 0x207 && p.opts.dryRun && p.opts.elevation === 3, JSON.stringify(p));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (fails.length) {
    for (const f of fails) console.error(`set_metatile selftest FAIL: ${f}`);
    process.exit(1);
  }
  console.log('set_metatile selftest OK (15 cases)');
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--selftest')) return selftest();
  try {
    const { layoutName, tiles, opts } = parseArgs(argv);
    const layout = findLayout(layoutName);
    const label = path.basename(path.dirname(layout.blockdata_filepath));
    for (const l of apply(layout, label, path.join(ROOT, layout.blockdata_filepath), tiles, opts)) console.log(l);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = { findLayout, apply, decode, encode };
