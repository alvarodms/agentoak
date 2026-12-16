# C428 — Sky Pillar Mach climb proven + check_quest_chain started (PARTIAL)

No ROM change: playtests, harness and one unfinished lint only. Runner suite 286/286.

## Done
- **Cleanup**: playtests/zz-probe-route131.json deleted (C427 shipped it failing). scripts/data/scene_releases.json rows flipped from `pending` to playtests: Route131 30,8 ShimmerSpotTrigger → route131-shimmer-surf-releases.json; SkyPillar_Top 14,9 CosmicArrival → sky-pillar-top-cosmic-arrival-releases.json (new: Cosmic arrival, Lv70 DEOXYS, run → faded box, expectControl).
- **Harness (src/emulator/playtest.ts + .test.ts)**: `ride` step (legs held without release, turn on the frame the leg's end tile is reached, `fallTo` MAP_X for a deliberate crack fall; errors "fell through at", "stopped at", "rolled past"; exported `ridePath`); `useKeyItem` `script: false` (bike mounts with no field script); `expectBike` mach/acro/none (gPlayerAvatar.flags offset 0, bits 1/2). Documented in playtests/README.md.
- **Climb playtests (VAR_SKY_PILLAR_STATE 3, cracked layouts)**: sky-pillar-mach-climb-1f-to-top (1F foot → 2F Mach ride → 3F → 4F ride + deliberate 6,4 fall to walled 3F (vanilla route: 4F 3,1 stairs only from 3F 7,1) → 5F → Top on foot, Rayquaza still asleep), sky-pillar-2f-crack-fall-recover, sky-pillar-4f-crack-fall-recover, sky-pillar-2f-edge-crack-no-strand (the 0,8 "glitch" pocket on 1F is a wall tile the player can step off: not a softlock), sky-pillar-acro-way-back-down (Acro Bike breaks the first crack, player falls with control, can walk out). **No softlock found, no ROM fix needed.**

## Not done (carry to C429)
- **check_quest_chain is RED and NOT in the Makefile/check_all.** Files: scripts/check_quest_chain.cjs (598 lines, Q1a reach + Q1b symbolic walk), scripts/data/quest_chains.json (15 saga steps), scripts/data/quest_chain_fixtures/c427-pacifidlog-elder-{pre-fix,current}.inc.
  - Real tree: 1 failure, step `ho-oh`: gate FLAG_CAUGHT_HO_OH, but the win branch sets FLAG_DEFEATED_HO_OH (flew away; hall_of_fame.inc:32 clears it, so Ho-Oh respawns after the next Hall of Fame). Manifest error, not a game bug: the gate must be a list [CAUGHT, DEFEATED] or the step needs `cases`. The failure path prints the label chain twice (MAX_TALKS re-talk); check the printer.
  - Selftest: fails "at least 3 pre-fix fixtures fail Q1b" (only C427 Pacifidlog exists; C425 WI 2F scientist and C426 Room 9 researcher fixtures missing; old scripts via `git show 1596cf6:`/`ec6fdbb:`) and "at least 1 Q1a plant" (0).
- Whole-saga continuity playtest; playtest segments (tech-debt 428).

## Index row
C428 | playtests sky-pillar-{mach-climb-1f-to-top,2f-crack-fall-recover,4f-crack-fall-recover,2f-edge-crack-no-strand,acro-way-back-down,top-cosmic-arrival-releases}.json (new), zz-probe-route131.json (deleted), playtests/README.md, scripts/data/scene_releases.json, scripts/check_quest_chain.cjs + data/quest_chains.json + data/quest_chain_fixtures/ (new, unwired), src/emulator/playtest.ts + playtest.test.ts
