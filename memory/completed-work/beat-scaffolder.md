# Beat scaffolder: new_beat.cjs (C405 refactor, tech-debt 368-404)

No ROM change. Mechanism, schema summary, CLI, idempotency and parity scope: [../codebase-facts/lints.md](../codebase-facts/lints.md) "new_beat scaffolder (C405)". The full config schema is the header comment of `pokeemerald/scripts/new_beat.cjs`.

## C405 files
- `pokeemerald/scripts/new_beat.cjs` (**new**): pure `lintConfig` / `planBeat(cfg, texts)` / `stripBeat` / `genSetupLines` / `genSkeletons` / `genRow`, JSON-as-text `arraySpans` / `appendElement` / `removeElement`, `parity(cfg)`, `lintTodos(root)`, `selftest()`. Reuses check_object_tiles (tileAt, tileProblems, collectDestinations, loaders), lib/beats.cjs (REGISTERS, validateRows), check_beats.cjs (crossCheck for SF/SFV), check_text_width.cjs (measure, MAX_WIDTH).
- `pokeemerald/scripts/beat_configs/v314-mine-to-give.json` (**new**): built by copying values from the live artifacts with a one-off node script (arc/seeFirst/beatsRow from the beats.json row, the five texts from scripts.inc, skeleton flags/vars/defeatedTrainers/party from playtests/mossdeep-wren-ungated.json, hypothesis verbatim from journal/cycle-0404.md), so nothing was retyped.
- `pokeemerald/scripts/beat_configs/selftest-sound.json` (**new**, fixture only, never applied live): SootopolisCity 28,34 (map_scan: 0x001 General_Grass MB_NORMAL c0 e3, no markers), WOMAN_5, SE_M_SKETCH delay 30, gate FLAG_BADGE07_GET, ends FLAG_KYOGRE_ESCAPED_SEAFLOOR_CAVERN.
- `pokeemerald/scripts/check_text_width.cjs`: run code wrapped in `main()`, `module.exports = { measure, MAX_WIDTH }`, `require.main === module` guard; output on MossdeepCity/scripts.inc and in check_all unchanged.
- `pokeemerald/Makefile`: `check_new_beat` target (selftest && v3.14 --parity && --lint-todos), listed in `.PHONY` beside check_generate_trainer and in `check_all` between check_generate_trainer and check_memory.

## Proofs (C405)
`make check_new_beat` output:
```
new_beat: plant 1 (no seeFirst) refused: missing seeFirst
new_beat: plant 2 (BIRCH in a text) refused: texts MossdeepCity_Text_CharmWrenMine: forbidden name "BIRCH" (v3.6 rule: no {PLAYER}/player/birch/notebook/ink)
new_beat: plant 3 (DOLL on the 35,27 wall) refused: object LOCALID_MOSSDEEP_CHARM_DOLL: tile MossdeepCity 35,27 refused: collision 1 (metatile 0x7C)
new_beat: plant 4 (DOLL elevation 3) refused: object LOCALID_MOSSDEEP_CHARM_DOLL: elevation comes from the map; remove the elevation key
new_beat: plant 5 (parity, DOLL localId renamed) refused: new_beat parity FAIL: v314-mine-to-give: cannot strip the live beat: object LOCALID_MOSSDEEP_CHARM_DOL not in live data/maps/MossdeepCity/map.json
new_beat: plant 6 (GRUNT gfx changed over the live GRUNT) refused: conflict, not stacking: object LOCALID_MOSSDEEP_CHARM_GRUNT in data/maps/MossdeepCity/map.json already present with different content
new_beat: sound fixture OK (5 blocks ADDED to a temp SootopolisCity; stub playse/waitse/delay, no msgbox; screenshot before talk; rerun all SKIP)
new_beat: lint-todos plant OK (2 leak(s) found in a temp tree)
new_beat parity: Setup/Hide at data/maps/MossdeepCity/scripts.inc:696 (appended after an @ new_beat marker) vs live :635; position is not compared
new_beat parity: v314-mine-to-give OK (map.json, beats.json byte-identical; Setup/Hide 13 lines identical; rerun 0 changes)
new_beat: selftest ok (6 plants refused, sound fixture, parity)
new_beat parity: Setup/Hide at data/maps/MossdeepCity/scripts.inc:696 (appended after an @ new_beat marker) vs live :635; position is not compared
new_beat parity: v314-mine-to-give OK (map.json, beats.json byte-identical; Setup/Hide 13 lines identical; rerun 0 changes)
new_beat --lint-todos: OK (no TODO(new_beat) in playtests/*.json checks or data/maps/**/scripts.inc)
```
- Each plant runs the CLI as a child process on a temp copy and asserts exit != 0 plus the reason line (plant 3 runs on a stripped copy, so only the tile reason fires).
- Manual leak plant: copied the generated mossdeep-wren-scaffold-ungated.json into pokeemerald/playtests/ → `make check_new_beat` "new_beat --lint-todos: playtests/mossdeep-wren-scaffold-ungated.json: checks still starts with TODO(new_beat); write the real playtest", `make: *** [Makefile:308: check_new_beat] Error 1`; file deleted → green again.
- `--out` on an unmodified copy of the live tree: 12 SKIP lines, the 3 files `cmp`-identical to live.
- Extra refusals checked by hand: seeFirst "A grunt says the doll is his." → SFV; 31-char text line; namesCause true + requires [] + non-TEMP hideFlag (3 lines); Route102 (no ON_TRANSITION) → "map has no OnTransition; add map_script by hand"; SootopolisCity 29,33 → "already holds object LOCALID_SOOTOPOLIS_MAXIE, setobjectxyperm LOCALID_SOOTOPOLIS_STEVEN (scripts.inc:116)".
- All 6 generated skeletons (v3.14 + sound fixture) pass the harness PlaytestSchema (one-off `npx tsx` with loadPlaytestFiles).
- `make -k check_all` → "=== All validation checks passed ===".

## Not built (left to later cycles)
- Movement-path scan (the tech-debt row's "every movement path") and the spawn-distance warp: skeletons boot on `spawn` directly.
- Maps without a MAP_SCRIPT_ON_TRANSITION refuse instead of getting one.
- Tech-debt 401-402 (before/neighbour playtests + text oracle) can be added as a new_beat mode.

- **C408: v3.16 was hand-written, not scaffolded.** The C405 schema cannot express an ungated always-present object (hideFlag "0", requires []), a coord_event `trigger` (tiles + VAR_TEMP gate + script), or a flag-keyed re-entry move (call_if_set flag → setobjectxyperm + setobjectmovementtype). Teach new_beat those three before the next beat that needs them; the movement-path scan is also still unbuilt.

## Index row
- **Cycles**: **405** (refactor, no ROM change) · **Files**: scripts/new_beat.cjs (new), scripts/beat_configs/v314-mine-to-give.json + selftest-sound.json (new), scripts/check_text_width.cjs (exports), Makefile (check_new_beat)
