# C416 Pacifidlog elders on the rafts + check_object_reach

**Bug (C415 observation):** TideElder (13,19) and CorsolaElder (6,19), both elevation-3 OLD_MAN objects, stood on MB_OCEAN_WATER e1 tiles with no raft neighbour, so nobody on foot could talk to them. The pre-fix lint also found the C186 CURRENT SAILOR at 15,16 on water (talkable from the 16,16/15,17 logs, but drawn standing in the sea), so he moved as well.

## Moves (PacifidlogTown map.json; graphics, scripts, flags, dialogue unchanged)
| Object | Old | New | Facing | Talk tile | local_id (new) |
|---|---|---|---|---|---|
| 4 TideElder | 13,19 FACE_DOWN | **15,20** (house-5 raft NW corner) | LEFT (14,20 is sea) | 15,21 facing up | LOCALID_PACIFIDLOG_TIDE_ELDER |
| 5 CurrentSailor | 15,16 FACE_LEFT | **15,14** (house-1 raft bottom row) | DOWN (15,15 is sea) | 16,14 / 14,14 | LOCALID_PACIFIDLOG_CURRENT_SAILOR |
| 6 CorsolaElder | 6,19 FACE_DOWN | **6,16** (PC raft west edge) | LEFT (5,16 is sea) | 6,17 facing up | LOCALID_PACIFIDLOG_CORSOLA_ELDER |

How they were picked: candidates are raft tiles reached on foot from the fly landing 8,16 (HEAL_LOCATION_PACIFIDLOG_TOWN), with collision 0, elevation 3, no warp/bg/coord event, Chebyshev ≥2 from every other object, Manhattan ≥4 from 0,14 and sea in an allowed facing; the nearest to the old tile wins (ties: lower y, lower x, facing order). **Relaxed:** the plan asked for behaviour MB_NORMAL, but Pacifidlog has no MB_NORMAL e3 tile (raft floor is MB_NO_RUNNING), so MB_NO_RUNNING was used. Corsola (down > left > right): 6,17 (d2, down) dropped because it is the only link from the PC raft to the west log bridge (R1 lost the House 4 door + raft elder), so 6,16 (d3, left) won over 7,17/8,18 by lower y. It strands the dead-end tiles 6,14-6,15 (no event there). Tide (right > down > left): 15,20 (d3) unique nearest; only left has sea (up is excluded). Sailor (same order as Tide): 15,14 (d2, down); it strands dead-end 14,12-14,14. No script references objects 4-6 by index or name (grepped data/ and src/).

## Pre-fix proof (`node scripts/check_object_reach.cjs` before the map.json edit, exit 1; the 7 KNOWN_ISSUES warnings omitted)
```
ERROR: R1 PacifidlogTown from 8,16: #4 OBJ_EVENT_GFX_OLD_MAN PacifidlogTown_EventScript_TideElder at 13,19 not talkable on foot (no reached neighbour at a matching elevation)
ERROR: R1 PacifidlogTown from 8,16: #6 OBJ_EVENT_GFX_OLD_MAN PacifidlogTown_EventScript_CorsolaElder at 6,19 not talkable on foot (no reached neighbour at a matching elevation)
ERROR: R2 PacifidlogTown:13,19 #4 OBJ_EVENT_GFX_OLD_MAN PacifidlogTown_EventScript_TideElder (elevation 3) stands on MB_OCEAN_WATER tile elevation 1
ERROR: R2 PacifidlogTown:15,16 #5 OBJ_EVENT_GFX_SAILOR PacifidlogTown_EventScript_CurrentSailor (elevation 3) stands on MB_OCEAN_WATER tile elevation 1
ERROR: R2 PacifidlogTown:6,19 #6 OBJ_EVENT_GFX_OLD_MAN PacifidlogTown_EventScript_CorsolaElder (elevation 3) stands on MB_OCEAN_WATER tile elevation 1
check_object_reach: 518 maps, 2897 objects (R2), 1 REQUIRED rows, 5 errors
```
After: `518 maps, 2897 objects (R2), 1 REQUIRED rows, 0 errors`; selftest 7/7; check_object_tiles unchanged (178 destinations, 0 errors).

## R2 count
19 objects on the sea on the first run (under the 30 noise cap, so R2 ships in check_all): **8 ALLOWLIST** (vanilla: Dewford Gym Laura 12,25 on e1 floor, Route109 Swimmer David 12,36, Route130 Mirage berry tree 52,9, SeafloorCavern_Room9 Kyogre awake+asleep 17,38 (one key), Underwater_SeafloorCavern stolen-sub objects 5-8,4), **3 fixed** (Pacifidlog above), **7 KNOWN_ISSUES** (hack-added, warning only, awaiting a move): MeteorFalls_1F_1R 9,14 colony researcher (MB_WATERFALL), Route110 15,75 migration twin Mia, Route110 12,60 birdwatcher, Route118 30,10 second-wave fisherman, Route120 18,24 second-wave ranger (pond), SlateportCity 38,9 postgame ex-Aqua grunt, TerraCave_End 15,18 Magma admin. MIN_OBJECTS 2317 = 80% of 2897.

## Playtests (5 new; suite 209/209 on the built ROM)
pacifidlog-tide-elder-on-foot (landing → 11 down, 9 right, 5 up, 2 left, 1 up), pacifidlog-tide-elder-draconid, pacifidlog-corsola-elder-on-foot (1 down, 2 left), pacifidlog-corsola-elder-badge7, pacifidlog-current-sailor-on-foot (1 down, 8 right, 3 up, face left). Each on-foot test checks the object's tile + facing first. Plan said expectBoxCount 2: the harness counts one box per msgbox (a `\p` page break is inside one box), so it is 1. A `face`/`talk` right after `walk` needs `{"wait": 16}` (walkOneTile returns mid-step).

## Index row
PacifidlogTown/map.json (objects 4-6 moved + local_ids); scripts/lib/map_reach.cjs (new); scripts/check_object_reach.cjs (new); scripts/map_scan.cjs (`--reachable-from`, selftest 21); Makefile (check_object_reach target, .PHONY, check_all); playtests/pacifidlog-{tide-elder-on-foot,tide-elder-draconid,corsola-elder-on-foot,corsola-elder-badge7,current-sailor-on-foot}.json; memory/claims.json check-all-order.
