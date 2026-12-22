#!/usr/bin/env node
'use strict';

// Cry-row guard (C440).
//
// PlayCryInternal (src/sound.c) does `species--` before SpeciesToCryId (src/pokemon.c), so every
// gSpeciesIdToCryId value in src/data/pokemon/cry_ids.h is a 0-based gCryTable row
// (sound/cry_tables.inc), not a species id. C439 found 30 custom rows written `= SPECIES_X`:
// one row late for Kanto/Johto bases (PINSIR_HOENN played TAUROS), scrambled for Hoenn bases
// (a Hoenn species id is not its cry row: TORCHIC_HOENN played WINGULL), and DEOXYS_HOENN read
// past the end of gCryTable. The playtest harness can't see this (expectCry resolves the tone
// through the same table), so this lint holds the rule:
//   R1 every value is an integer literal or `SPECIES_<X> - 1` with SPECIES_<X> <= SPECIES_CELEBI.
//      A bare `SPECIES_X` (no `- 1`) fails, and so does `SPECIES_<Hoenn> - 1`.
//   R2 every resolved value is < the gCryTable row count (counted, never hard-coded).
//   R3 every custom row (species after SPECIES_CHIMECHO) has a CUSTOM_BASE entry. A base species
//      fixes the expected row: base <= CELEBI -> base id - 1; Hoenn base -> the base's own row in
//      cry_ids.h. A dedicated cry fixes the gCryTable label at the row.
// Output: `cry_ids: N rows, 0 failures (gCryTable M rows)`; exit 1 on any failure.
// `--selftest` plants the C439 failure shapes on in-memory copies.

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SPECIES_H = path.join(ROOT, 'include/constants/species.h');
const CRY_IDS_H = path.join(ROOT, 'src/data/pokemon/cry_ids.h');
const CRY_TABLES = path.join(ROOT, 'sound/cry_tables.inc');

// Every species after SPECIES_CHIMECHO in cry_ids.h. { base } = sounds like that species;
// { cry } = its own gCryTable row with that label. A new species without a row here FAILs.
const CUSTOM_BASE = {
  RIOLU: { cry: 'Cry_Riolu' },
  LUCARIO: { cry: 'Cry_Lucario' },
  WEAVILE: { cry: 'Cry_Weavile' },
  GIBLE: { cry: 'Cry_Gible' },
  GABITE: { cry: 'Cry_Gabite' },
  GARCHOMP: { cry: 'Cry_Garchomp' },
  CORSOLA_HOENN: { base: 'CORSOLA' },
  GROWLITHE_HOENN: { base: 'GROWLITHE' },
  ARCANINE_HOENN: { base: 'ARCANINE' },
  DUSKNOIR: { base: 'DUSCLOPS' },
  HONCHKROW: { base: 'MURKROW' },
  FROSLASS: { base: 'SNORUNT' },
  MAMOSWINE: { base: 'PILOSWINE' },
  BAGON_HOENN: { base: 'BAGON' },
  VULPIX_HOENN: { base: 'VULPIX' },
  NINETALES_HOENN: { base: 'NINETALES' },
  FARIGIRAF: { base: 'GIRAFARIG' },
  PINSIR_HOENN: { base: 'PINSIR' },
  STANTLER_HOENN: { base: 'STANTLER' },
  DEOXYS_HOENN: { base: 'DEOXYS' },
  GLIGAR_HOENN: { base: 'GLIGAR' },
  GLISCOR_HOENN: { base: 'GLIGAR' },
  AMBIPOM: { base: 'AIPOM' },
  CARBINK: { base: 'NOSEPASS' },
  TOXAPEX: { base: 'TENTACRUEL' },
  LOTAD_HOENN: { base: 'LOTAD' },
  LOMBRE_HOENN: { base: 'LOMBRE' },
  LUDICOLO_HOENN: { base: 'LUDICOLO' },
  SHROOMISH_HOENN: { base: 'SHROOMISH' },
  BRELOOM_HOENN: { base: 'BRELOOM' },
  TREECKO_HOENN: { base: 'TREECKO' },
  GROVYLE_HOENN: { base: 'GROVYLE' },
  SCEPTILE_HOENN: { base: 'SCEPTILE' },
  TORCHIC_HOENN: { base: 'TORCHIC' },
  COMBUSKEN_HOENN: { base: 'COMBUSKEN' },
  BLAZIKEN_HOENN: { base: 'BLAZIKEN' },
  MUDKIP_HOENN: { base: 'MUDKIP' },
  MARSHTOMP_HOENN: { base: 'MARSHTOMP' },
  SWAMPERT_HOENN: { base: 'SWAMPERT' },
};
// Vanilla dedicated rows checked by label too (the last vanilla row before the custom block).
const DEDICATED_VANILLA = { CHIMECHO: 'Cry_Chimecho' };

function parseSpecies(text) {
  const ids = {};
  for (const m of text.matchAll(/^#define SPECIES_(\w+) (\d+)\s*$/gm)) ids[m[1]] = Number(m[2]);
  return ids;
}

function parseCryRows(text) {
  const rows = [];
  text.split('\n').forEach((line, i) => {
    const m = line.match(/^\s*\[SPECIES_(\w+) - 277\] = ([^,]+),/);
    if (m) rows.push({ name: m[1], expr: m[2].trim(), line: i + 1 });
  });
  return rows;
}

function parseCryTable(text) {
  const labels = [];
  let inTable = false;
  for (const line of text.split('\n')) {
    if (/^gCryTable::/.test(line)) { inTable = true; continue; }
    if (/^gCryTable_Reverse::/.test(line)) break;
    const m = inTable && line.match(/^\s*cry (\w+)/);
    if (m) labels.push(m[1]);
  }
  return labels;
}

function check({ speciesText, cryIdsText, cryTableText, customBase = CUSTOM_BASE }) {
  const ids = parseSpecies(speciesText);
  const rows = parseCryRows(cryIdsText);
  const table = parseCryTable(cryTableText);
  const failures = [];
  const fail = (row, msg) => failures.push(`cry_ids.h:${row.line} SPECIES_${row.name}: ${msg}`);
  if (ids.CELEBI === undefined || ids.CHIMECHO === undefined) failures.push('parser: SPECIES_CELEBI / SPECIES_CHIMECHO not found in species.h');
  if (rows.length < 100) failures.push(`parser: only ${rows.length} cry_ids.h rows`);
  if (table.length < 386) failures.push(`parser: only ${table.length} gCryTable rows`);
  if (failures.length) return { failures, rows, table };

  // R1 + R2: resolve every value.
  const value = {};
  for (const row of rows) {
    let v;
    let m;
    if (/^\d+$/.test(row.expr)) v = Number(row.expr);
    else if ((m = row.expr.match(/^SPECIES_(\w+) - 1$/))) {
      if (ids[m[1]] === undefined) { fail(row, `R1 unknown species in \`${row.expr}\``); continue; }
      if (ids[m[1]] > ids.CELEBI) { fail(row, `R1 \`${row.expr}\`: a Hoenn species id is not its cry row; copy SPECIES_${m[1]}'s own row value`); continue; }
      v = ids[m[1]] - 1;
    } else if (/^SPECIES_\w+$/.test(row.expr)) {
      fail(row, `R1 \`${row.expr}\` is one gCryTable row late (PlayCryInternal does species--); write \`${row.expr} - 1\` for a Kanto/Johto base or the base's literal row for a Hoenn base`);
      continue;
    } else { fail(row, `R1 unsupported value \`${row.expr}\``); continue; }
    if (v >= table.length) { fail(row, `R2 row ${v} is past gCryTable (${table.length} rows)`); continue; }
    value[row.name] = v;
  }

  // R3: custom rows match their declared base or dedicated cry.
  const vanillaRow = (name) => {
    if (ids[name] <= ids.CELEBI) return ids[name] - 1;
    return value[name];
  };
  const checkDedicated = (row, label) => {
    if (value[row.name] === undefined) return;
    const got = table[value[row.name]];
    if (got !== label) fail(row, `R3 row ${value[row.name]} is ${got}, expected ${label}`);
  };
  for (const row of rows) {
    if (DEDICATED_VANILLA[row.name]) { checkDedicated(row, DEDICATED_VANILLA[row.name]); continue; }
    if (!(ids[row.name] > ids.CHIMECHO)) continue;
    const entry = customBase[row.name];
    if (!entry) { fail(row, 'R3 custom species has no CUSTOM_BASE entry: add it to CUSTOM_BASE in scripts/check_cry_ids.cjs'); continue; }
    if (entry.cry) { checkDedicated(row, entry.cry); continue; }
    if (ids[entry.base] === undefined) { fail(row, `R3 CUSTOM_BASE base SPECIES_${entry.base} not in species.h`); continue; }
    if (ids[entry.base] > ids.CHIMECHO) { fail(row, `R3 CUSTOM_BASE base SPECIES_${entry.base} is itself custom`); continue; }
    const want = vanillaRow(entry.base);
    if (want === undefined) { fail(row, `R3 base SPECIES_${entry.base} has no valid row of its own`); continue; }
    if (value[row.name] !== undefined && value[row.name] !== want) {
      fail(row, `R3 row ${value[row.name]} (${table[value[row.name]]}), expected ${want} (${table[want]}, SPECIES_${entry.base})`);
    }
  }
  for (const name of Object.keys(customBase)) {
    if (!rows.some((r) => r.name === name)) failures.push(`CUSTOM_BASE: SPECIES_${name} has no cry_ids.h row (stale entry)`);
  }
  return { failures, rows, table };
}

function load() {
  return {
    speciesText: fs.readFileSync(SPECIES_H, 'utf8'),
    cryIdsText: fs.readFileSync(CRY_IDS_H, 'utf8'),
    cryTableText: fs.readFileSync(CRY_TABLES, 'utf8'),
  };
}

function selftest() {
  const live = load();
  const clean = check(live);
  let ok = true;
  const expect = (label, res, pattern) => {
    const hit = res.failures.some((f) => pattern.test(f));
    console.log(`  ${hit ? 'ok  ' : 'MISS'} ${label}${hit ? '' : ` (got: ${res.failures.join(' | ') || 'no failures'})`}`);
    if (!hit) ok = false;
  };
  const plant = (name, expr) => {
    const re = new RegExp(`(\\[SPECIES_${name} - 277\\] = )[^,]+,`);
    if (!re.test(live.cryIdsText)) throw new Error(`selftest: no row for ${name}`);
    return { ...live, cryIdsText: live.cryIdsText.replace(re, `$1${expr},`) };
  };
  console.log(`  ${clean.failures.length === 0 ? 'ok  ' : 'FAIL'} clean tree passes${clean.failures.length ? `: ${clean.failures.join(' | ')}` : ''}`);
  if (clean.failures.length) ok = false;
  expect('(a) PINSIR_HOENN = SPECIES_PINSIR fails R1', check(plant('PINSIR_HOENN', 'SPECIES_PINSIR')), /PINSIR_HOENN: R1 .*one gCryTable row late/);
  expect('(b) DEOXYS_HOENN = SPECIES_DEOXYS fails', check(plant('DEOXYS_HOENN', 'SPECIES_DEOXYS')), /DEOXYS_HOENN: R1/);
  expect('(b2) DEOXYS_HOENN = 410 fails R2', check(plant('DEOXYS_HOENN', '410')), /DEOXYS_HOENN: R2 row 410 is past gCryTable/);
  expect('(c) TORCHIC_HOENN = SPECIES_TORCHIC - 1 fails R1', check(plant('TORCHIC_HOENN', 'SPECIES_TORCHIC - 1')), /TORCHIC_HOENN: R1 .*Hoenn species id/);
  const noToxapex = { ...CUSTOM_BASE };
  delete noToxapex.TOXAPEX;
  expect('(d) TOXAPEX missing from CUSTOM_BASE fails R3', check({ ...live, customBase: noToxapex }), /TOXAPEX: R3 .*add it to CUSTOM_BASE/);
  expect('(e) PINSIR_HOENN = SPECIES_SCYTHER - 1 fails R3', check(plant('PINSIR_HOENN', 'SPECIES_SCYTHER - 1')), /PINSIR_HOENN: R3 row 122/);
  expect('(f) TORCHIC_HOENN = 271 fails R3', check(plant('TORCHIC_HOENN', '271')), /TORCHIC_HOENN: R3 row 271/);
  expect('(g) GIBLE = 392 fails R3 label', check(plant('GIBLE', '392')), /GIBLE: R3 row 392 is Cry_Gabite, expected Cry_Gible/);
  console.log(ok ? 'check_cry_ids selftest: OK' : 'check_cry_ids selftest: FAILED');
  return ok;
}

function main() {
  if (process.argv.includes('--selftest')) process.exit(selftest() ? 0 : 1);
  const res = check(load());
  for (const f of res.failures) console.log(`FAIL ${f}`);
  console.log(`cry_ids: ${res.rows.length} rows, ${res.failures.length} failures (gCryTable ${res.table.length} rows)`);
  process.exit(res.failures.length ? 1 : 0);
}

if (require.main === module) main();

module.exports = { check, parseSpecies, parseCryRows, parseCryTable, CUSTOM_BASE };
