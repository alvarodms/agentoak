# v3.16 "Steps aside": tile scans and spec evidence (C407 planning; build C408)

No pokeemerald file changed in C407. The spec lives in strategy-notes.md "v3.16 Steps aside". This file holds the scans behind it. Scratch tools: /tmp/c407/bfs.cjs (player BFS over `map_scan` output that applies collision, MB_IMPASSABLE_* in both directions, MB_JUMP_* ledges, and the elevation rules of event_object_movement.c:7707 IsElevationMismatchAt + :7759 ObjectEventUpdateElevation). It was not committed; tech-debt 406's tracer would replace it.

## Victory Road topology (C407, LAYOUT_VICTORY_ROAD_1F 46x45, B1F/B2F 46x31)
- **1F holds two disconnected regions.** West (480 tiles): entrance warp 15,40 → stairs 13,27-28 → e4 bridge rows 25-26 → Wally triggers 2,23/3,23 → ladder 9,14 (to B1F 8,3). East (186 tiles): ladder 21,32 (from B1F warp 5 = 20,21) → exit 39,5. Region reachability came from the BFS run from each warp.
- **B1F**: from 8,3 the player reaches only 22 tiles before the Strength boulders 4,7 / 9,10. The 20,21 ladder up to 1F east sits behind boulder/rock pairs 20-21,25-26. All B1F boulders and rocks are FLAG_TEMP_11-1F (reset every load). Every player pushes them (vanilla HM gate), so there is no persistent state.
- **1F west, after the Wally battle (2,23 → 9,14)**: the BFS chokepoint pass (remove a tile, check whether the target is still reachable) finds **no one-tile chokepoint**. The column is 2-3 wide (x 2-4). The only west chokepoint is 13,26-29, BEFORE Wally.
- **1F east (21,31 → 31,10 / 39,5)**: the chokepoints are **21,28 21,29 21,30** (and 21,31, the start tile) plus **33,28 33,29 33,30 33,31**. After 33,31 there are two routes north: the e3 column under the e15 bridge 29-33,17-18, and stairs 39,19-21 to the e4 bridge.

## Chosen tiles (map_scan C407)
```
21,27  0x209 ?  MB_IMPASSABLE_NORTH  c0 e4      A (aside). Entered moving north (IsSouthBlocked false), wall north/west
21,28  0x211 ?  MB_CAVE  c0 e4                  walk path (stairhead)
21,29  0x204 ?  MB_NORMAL  c0 e0                S (stand), the stairs: 20,29 and 22,29 are c1
21,30  0x204 ?  MB_NORMAL  c0 e0                between T and S (stairs)
21,31  0x201 ?  MB_CAVE  c0 e3                  T (trigger); only tile linking the ladder pocket 20-22,31/20,32/22,32 to the stairs
21,32  0x205 ?  MB_LADDER  c0 e3  [warp -> MAP_VICTORY_ROAD_B1F]   arrival
```
- None of S/A/T/21,28 carries a warp, coord, bg or object marker (`map_scan VictoryRoad_1F 19-23 26-33`, 40 tiles).
- **new_beat --dry-run** (draft config in /tmp/c407/cfg, not committed; the gate and hide flag were placeholders): `ADDED data/maps/VictoryRoad_1F/map.json: object LOCALID_VICTORY_ROAD_CHALLENGER (21,29 elevation 0 from map.bin)`, and `call ... before VictoryRoad_1F_OnTransition's end`, so R-EXIT does not fire. Same verdict for 21,28 (e4), 21,27 (e4), 21,31 (e3). The text lint passed: measure() gives 75 px / 132 px (MAX_WIDTH 208).
- **Visibility**: screen rows pos.y-4..pos.y+5 (codebase-facts/maps-and-objects.md:44). From arrival 21,32, S is 3 rows up (on screen). From T 21,31, A is 4 rows up (top row, on screen).
- **North approach is impossible before T**: the 1F east region touches only warps 21,32 and 39,5. 39,5 leads to Ever Grande's League half. The League fly point needs FLAG_LANDMARK_POKEMON_LEAGUE (src/region_map.c:2007), which the player only gets after the exit, so every first visit arrives at 21,32 and must step on T. That makes the talk script's unset-flag branch defensive only. Its N,N walk moves away from a player on 21,30, the only tile she can be spoken to from before T fires.

## Rule (d) distances (Manhattan M = 4-connected tile steps; Chebyshev C listed too)
| Reference | S 21,29 | path 21,28 | A 21,27 | T 21,31 |
|---|---|---|---|---|
| Edgar 33,22 sight 33,23-25 | M16 | M15 | M14 | M18 |
| Hope 6,15 sight 2-5,15 | M29 | M28 | M27 | M31 |
| Albert 27,34 sight 27,35-37 / 28-30,34 | M11 | M12 | M13 | M9 |
| Katelynn 29,17 / Quincy 32,17 sight 30-31,17 | M20 | M19 | M18 | M22 |
| Wally triggers 2,23/3,23 | M24 | M23 | M22 | M26 |
| Entrance Wally 12,25 (+2,24/3,24) | M13 | M12 | M11 | M15 |
| Exit Wally 31,9 | M30 | M29 | M28 | M32 |
| ClawMarkHiker 20,35 + talk tiles 20,34 / 19,35 / 21,35 (20,36 is c1) | M6 | M7 | M8 | **M4, C3** (20,34) |

The metric used is Manhattan, the tile-step count, which is also how trainer sight is counted along a line. **Open item**: under Chebyshev, T is 3 from the hiker's north talk tile 20,34. That tile belongs to the WEST region (BFS: 20,34 is in west, not east), behind c1 rows 32-33 x19-26 and an elevation change, so no player can stand on both in one visit. If a reviewer reads (d) as Chebyshev, the closest passing candidate is S 21,28 / T 21,30 / A 22,27 (T C4 from 20,34). It **breaks (b)**: 22,27 is the top row of the 2-wide corridor rows 27-28, not a nook.

## Rejected
- **33,28-31 stretch** (S 33,30 / A 32,31 dead-end nook / T 33,28): breaks (d). T 33,28 is M3 from Edgar's sight tile 33,25.
- **S 21,30**: T would be 21,32, a warp (breaks e).
- **B1F/B2F**: B1F's only 1-wide stretch on the path (x 9 rows 8-9) runs through the Strength-boulder puzzle (breaks a). B2F needs Surf (238 MB_OCEAN_WATER, 18 MB_WATERFALL tiles).

## Engine facts found on the way
- **Immediate coord triggers cannot move NPCs**: `"var": "0"` = TRIGGER_RUN_IMMEDIATELY (include/constants/vars.h:312) → RunScriptImmediately (src/script.c:265-270, field_control_avatar.c:886-889), which runs synchronously and stops at the first wait. So the v3.16 trigger must be var-gated: VAR_TEMP_1 == 0 (unused on VictoryRoad_1F, grep C407). **Suspected hang (not run; there is no ROM in a planning cycle)**: Route102_EventScript_MigrationGlimpse (data/maps/Route102/scripts.inc:144-156, coord 22,13 c1 + 23,13 walkable) and Route116_EventScript_MigrationGlimpse (coord 38,14 / 39,14, open grass) are immediate triggers (`"var": "0"`) that `lock`, `applymovement` + `waitmovement` and `msgbox`. In RunScriptImmediately a native wait returns TRUE every pass (script.c:80-88), so the `while` at :269 should spin forever on waitmovement. Route104's copy is var-gated (VAR_ROUTE104_STATE 0), so it is safe. The script runs only with FLAG_ADVENTURE_STARTED set and its own glimpse flag unset. No playtest walks those tiles (grep "Glimpse" in playtests/: 0). **C408 step 0**: one playtest per route.
- **Object elevation on stairs**: the template elevation comes from map.bin (0 at 21,29). UpdateObjectEventElevationAndPriority (event_object_movement.c:7736) re-reads the tile each frame, so after setobjectxyperm to 21,27 she draws at e4 priority (sElevationToPriority[4] = 1).

## C408 build steps (order)
1. new_beat.cjs walk-path scan: a `path` key on an object (list of steps). Every tile must be collision 0, have no warp/coord/bg event, no other object and no setobjectxyperm destination, and pass the same elevation rule as the player BFS. Planted fail: a path through 20,29 (c1) must be refused.
2. Schema additions this beat needs (the C405 schema refuses them today): `hideFlag: "0"` with `requires: []` for an ungated always-present object; a `trigger` (coord_event tiles + var + script); a `persist` re-entry block (call_if_set flag → setobjectxyperm + setobjectmovementtype). Teach them, or hand-write the coord_event and re-entry block and record why.
3. Rename FLAG_UNUSED_0x03C in place (`make check_flag_values` / `check_flags` must stay green), write the scripts, add beats.json row v316-steps-aside, MIN_ROWS 26 → 27 (scripts/lib/beats.cjs:36), add the 4 playtests, measure S1-S7.
