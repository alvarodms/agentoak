# C424 — Ho-Oh reachable by walking + world_graph lint (DONE C424)

## Finding this closes (saga unblock)
C115 put the Ho-Oh Lv70 encounter on CaveOfOrigin_UnusedRubySapphireMap3, a map nothing led to (no warp, connection or script; C423 DEAD-pass finding). Birch's `BirchLab_EventScript_HoOhCaught` is the only setter of FLAG_PRIMAL_STIRRING_STARTED, so the **legendary saga past Ho-Oh (Primal Stirring → Sky Guardian) was unreachable from C115 to C423**. C424 makes it walkable; the walk-in playtest goes all the way to Birch setting FLAG_PRIMAL_STIRRING_STARTED.

## The hole (ROM)
- **Tile 6,5** on CaveOfOrigin_B1F; the fall lands on 6,5 of Map3 (warphole MAP_UNDEFINED → SetWarpDestinationToFixedHoleWarp keeps x,y).
- Why 6,5: rule (a) B1F e3 MB_CAVE floor, reached on foot from 9,4, off column 9, a pocket tile beside the ring path (6,4/5,5 stay open, so the player walks around it); (b) 3 left / 1 down of the arrival tile 9,4, on screen; (c) Map3 6,5 is e3 floor, reaches the 9,5 trigger and the 12,6 exit ladder. **Tie with 12,5** (same |dx| 3, same y 5): 12,5 lands on Map3 directly above the 12,6 exit ladder (one DOWN press leaves), so 6,5. Map3 needed no setmetatile.
- Map3 12,6 is MB_LADDER (fires on step, TryStartWarpEventScript) → B1F warp 0 at 9,3: the exit works as-is (plan step 10 not needed).
- `CaveOfOrigin_B1F/scripts.inc`: header ON_LOAD `CaveOfOrigin_B1F_OnLoad` (FLAG_SYS_GAME_CLEAR and FLAG_LEGENDS_AWAKENED → `setmetatile 6, 5, METATILE_Cave_CrackedFloor_Hole, FALSE`; 0x206 is MB_CRACKED_FLOOR_HOLE in gTileset_Cave), ON_FRAME_TABLE `CaveHole_CheckFallDownHole`, ON_TRANSITION `CaveHole_FixCrackedGround` (always, ungated), ON_RESUME `CaveOfOrigin_B1F_SetHoleWarp` (setstepcallback STEP_CB_CRACKED_FLOOR + setholewarp MAP_CAVE_OF_ORIGIN_UNUSED_RUBY_SAPPHIRE_MAP3). No text/weather/music change.
- `CaveOfOrigin_UnusedRubySapphireMap3/map.json`: Ho-Oh object script 0x0 → CaveOfOrigin_Depths_EventScript_HoOh (no tile next to 9,3 is standable, row 4 is wall, so this is for consistency, not a new way in). scripts.inc: one C424 comment above CaveOfOrigin_Depths_OnTransition (the FLAG_LEGENDS_AWAKENED setwarp gate is now a vestigial guard).

## Playtests (all pass; suite 245/245)
- `cave-of-origin-hooh-walk-in`: Sootopolis 31,17 → Entrance → 1F (11,15 / 6,15 / 6,6 / 14,6 waypoints, ladder 14,5) → B1F 9,3 → 9,4, screenshot `b1f-hole-from-arrival` (dark hole square visible through the vanilla fog) → 6,4, step down, fall → Map3 6,5, screenshot `map3-landing` (popup "CAVE OF ORIGIN", Ho-Oh at 9,3, ladder visible, same fog) → 9,5 trigger, cry, Master Ball catch → `warp` to Birch's lab 6,5 → talk: "HO-OH" text, FLAG_PRIMAL_STIRRING_STARTED. Scenario needs VAR_PETALBURG_GYM_STATE 7 or Birch is not in his lab (ProfBirch_EventScript_UpdateLocation), and VAR_SOOTOPOLIS_CITY_STATE 6 (post-gym; Expert on 31,18).
- `cave-of-origin-b1f-sealed-before-awakening`: GAME_CLEAR, no LEGENDS_AWAKENED: `b1f-before` shows no hole; walks over 6,5 and on to 5,5, no fall.
- `cave-of-origin-hooh-chamber-exit`: Map3 12,7 with FLAG_CAUGHT_HO_OH: object 1 absent, walk up → B1F 9,3, `b1f-after-exit` (hole still visible).
- `cave-of-origin-b1f-hole-fall-releases`: scene-release row for the hack ON_FRAME key "CaveOfOrigin_B1F VAR_ICE_STEP_COUNT 0 EventScript_FallDownHole" (check_playtest R7 asked for it): boot B1F 6,4, step into the hole, land Map3 6,5, expectControl right. Row added at the top of scripts/data/scene_releases.json.
- scene_releases.json: the 9 `pending: C425` surf rows re-targeted to **C426** (the surf harness moved; C425 = Mauville thunder call-back), each why prefixed "re-targeted C424".
- `cave-of-origin-hooh-trigger-releases` (C423): checks text now says entry is the C424 hole; it still boots inside for speed.
- Risk 3 looked at: Map3 is MUS_CAVE_OF_ORIGIN while B1F is MUS_NONE (vanilla values; music changes on the fall, not checked by ear). Popup and fog are fine. No findings.

## world_graph lint (`make check_world_graph`, in check_all after check_coord_triggers)
- `scripts/lib/world_graph.cjs`: map graph (warps, connections, map scripts.inc warp*/set*warp incl. setholewarp, shared-script + heal-location + C SetWarpDestination edges as global `*`, C_GROUP_WARPS for secret bases). `reachableFrom`, `pathTo` (edge provenance file:line), `WARP_BEHAVIORS`.
- `scripts/check_world_graph.cjs`: W1 (hack content reachable; SCRIPT_ONLY 9 rows), W2 (warp tile can fire; vanilla warps exempt via baseline). Selftest 15 cases incl. real data with the hole edge dropped → W1 fails on Map3.
- `scripts/data/vanilla_world.json` (new): pret/pokeemerald 6794a61 maps, object scripts, warp tiles.
- Real run: 518 maps, 1662 edges, 487 reached; 177 hack items on 61 maps all reached; 31 vanilla orphans INFO; W2 1313 warps, 128 vanilla exempt.

## Files
pokeemerald/data/maps/CaveOfOrigin_B1F/scripts.inc, data/maps/CaveOfOrigin_UnusedRubySapphireMap3/map.json + scripts.inc, playtests/cave-of-origin-hooh-walk-in.json, cave-of-origin-b1f-sealed-before-awakening.json, cave-of-origin-hooh-chamber-exit.json, cave-of-origin-hooh-trigger-releases.json (checks text), cave-of-origin-b1f-hole-fall-releases.json, scripts/data/scene_releases.json, scripts/lib/world_graph.cjs, scripts/check_world_graph.cjs, scripts/data/vanilla_world.json, Makefile. Memory: claims.json check-all-order, codebase-facts/lints.md check_all list, script-trap-lints.md, maps-and-objects.md, player-journey-map.md, strategy-notes.md rows 424-426.
