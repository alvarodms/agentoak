# v3.17 DAX at Victory Road B1F (C414): the first real scene fight

## Pre-registered criteria (written C414 before building or measuring, verbatim from the plan)
- D1: talking to DAX shows "I've got a whole plan now." then a battle whose intro reads COOLTRAINER DAX. REMY appears nowhere in intro, defeat or post text.
- D2: party is SANDSLASH then VIBRAVA at the Gameplay Designer's levels and moves. Natures and personalities are logged, not predicted.
- D3: the defeat text is exactly "I studied every fight\nyou had. Just not this one."
- D4: after the win the script returns, FLAG_VICTORY_ROAD_DAX_DEFEATED is set, and the player walks one tile.
- D5: after a whiteout to DAX the player regains control in the overworld and the flag stays clear.
- D6: re-talk after a win shows only "…" and starts no battle.
- D7: a second scene battle in the same session (NavelRock fixture A after DAX) shows REMY's own name and party.
- D8: a prepared player wins with ≤1 faint. If the fight is easy, he is NOT made harder.
- D9: check_intent I6 holds, and its planted fail fails with id I6.
- D10: the whole suite passes, including the four victory-road-steps-aside playtests.

GD prediction (before any run): prepared = win, 0 faints, ~4-6 turns, SANDSLASH then VIBRAVA, LUDICOLO_HOENN alone. Pre-chosen dial (only if >1 faint AND faintCauses has a SANDSLASH/ key): SANDSLASH MOVE_EARTHQUAKE → MOVE_DIG.

## Build (C414)
- **Row**: scripts/trainer_configs/scene_dax.json (mode scene, name DAX, pic TRAINER_PIC_YOUNGSTER, GD party verbatim: SANDSLASH 42 EQ/SLASH/SWIFT/DEFENSE CURL, VIBRAVA 43 DIG/CRUNCH/DRAGON BREATH/FAINT ATTACK, iv 180, no item) → generate_trainer --dry-run, then for real: include/constants/scene_trainers.h `SCENE_TRAINER_DAX 2`, COUNT 3; src/data/scene_trainer_parties.h sSceneParty_Dax (NoItemCustomMoves) + sSceneName_Dax + row. No C edits.
- **Flag**: include/constants/flags.h FLAG_UNUSED_0x03D → FLAG_VICTORY_ROAD_DAX_DEFEATED (0x3D). check_flag_values "free pool 132", OK. Next free 0x3E (claims.json next-free-flag).
- **Object**: VictoryRoad_B1F/map.json object 22 (appended) LOCALID_VICTORY_ROAD_DAX, OBJ_EVENT_GFX_YOUNGSTER, 18,16 e3, MOVEMENT_TYPE_FACE_LEFT, range 0, TRAINER_TYPE_NONE, sight 0, flag 0. No coord trigger.
- **Script**: VictoryRoad_B1F/scripts.inc end: EventScript_Dax (lock, faceplayer, goto_if_set flag → DaxAfter, msgbox intro, closemessage, cleartrainerflag TRAINER_SCENE, setvar VAR_SCENE_TRAINER SCENE_TRAINER_DAX, trainerbattle_no_intro, setflag, release) / EventScript_DaxAfter ("…") / 3 texts. No other dialogue, no advice, no type named.
- **I6**: scripts/check_intent.cjs (config name/pic, row pic, TRAINER_SCENE class, exact defeat strings; scene_dax.json read in addition to data/src/include). 2 selftest plants (row pic, config pic → COOLTRAINER_M).
- **Beats**: no beats.json row (check_beats does not require one: VictoryRoad_B1F is not a beat map, no W-ORPHAN; a scene fight is not a discovery beat).

## Placement (Step 3): 18,16 facing left
Scratch BFS /tmp/c414/bfs.cjs over `node scripts/map_scan.cjs VictoryRoad_B1F 0-45 0-30` (not committed; same rules as /tmp/c407: c0, jumps, e0/e15 transitional, people block, boulders/rocks treated as cleared for the player). Boulder reach = over-approximation: any tile a boulder can be pushed into from any start (player assumed anywhere walkable).
- Arrival warps reaching 20,21: **17,16** (B2F warp 2, ladder; 24 steps: 17,16 17,17 16,17 16,18 16,19 16,20 15,20 15,21-15,25 16,25-19,25 20,25 21,25 22,25 22,24-22,21 21,21 20,21) and **5,26** (B2F warp 3; 40 steps via 4,18 → row 18 → 14,18 14,19 15,19 then the same column 15). 30,25 / 42,25 / 42,2 / 8,3 do not reach it. The last stretch 22,21-22,25 + 21,21 is a one-tile chokepoint corridor; 15,20 / 15,21 are chokepoints.
- **Within 6 (rule b) every walkable off-path tile is boulder-reachable** (182 tiles in the over-approx): 22,20 (M3, a boulder pushed 21,25 → 22,25 then up column 22 lands there; DAX there would stop it on 22,21 and wall the ladder), 18,17, 14,21, 19,26, 20,27 (notadj). So (b) widened to 10: the only tile left is **18,16 (M7, e3, MB_CAVE)**: adjacent to the 17,16 arrival, not on any path, not a chokepoint (both warps still reach 20,21 with it blocked), no warp/coord/bg/object; boulders cannot enter it (pushes need the player on 16,16 or 18,18, both walls). Boulders/rocks at 20,25 / 21,25 / 20,26 / 21,26 / 18,12 untouched.
- (e) the player steps off the 17,16 ladder on his left → MOVEMENT_TYPE_FACE_LEFT. Players on the 5,26 route pass 14,18-14,19, 4-5 tiles from him, and can walk up 16,17 → 18,17 to him. Mitchell (14,16 face down) and Halle (14,20) sight lines do not touch 17,16 / 18,16 / 18,17.
- Challenger rule: different floor (1F 21,27-29), so the ≥10-tile and sight rules hold trivially.

## Measured on the built ROM (C414)
| | Evidence | Verdict |
|---|---|---|
| D1 | -first: transcript "I've got a whole plan now."; waitForBattleText "would like to battle" (forbid REMY) + expectBattleText "COOLTRAINER DAX"; expectNoText REMY after; screenshot dax-intro shows the Youngster portrait | PASS |
| D2 | SANDSLASH 42 **personality 659592 (0xa1088), nature 17 QUIET**; VIBRAVA 43 **personality 1218184 (0x129688), nature 9 LAX** (seeded by the slot name REMY; now pinned in -first and -then-scene-fixture) | PASS (logged) |
| D3 | battle text "I studied every fight you had. Just not this one." (flattened); the \n split is pinned by I6; check_text_width widest 139px | PASS |
| D4 | expectFlag true, CB2_Overworld, walk down 17,16 → 17,17 | PASS |
| D5 | -whiteout: MAGIKARP 5 lost in 1 turn (SANDSLASH/SLASH); respawn Petalburg City 10,20 (the boot scenario's last heal location), CB2_Overworld, walk right → 11,20, flag false | PASS |
| D6 | re-talk from 18,17 facing up: "…", expectBoxCount 1, no "plan"/"studied"/REMY, CB2_Overworld, flag true, then walk left | PASS |
| D7 | -then-scene-fixture: DAX then warp NavelRock 4,4, fixture A "COOLTRAINER REMY", POOCHYENA 5 / WURMPLE 6, money 288, "Scene row A: control returned.", DAX forbidden throughout | PASS |
| D8 | -prepared: **win, 0 faints, 5 turns**, foeKOOrder SANDSLASH t2 / VIBRAVA t5, foe moves DEFENSE CURL t1, DIG t4 (one GIGA DRAIN missed), LUDICOLO_HOENN alone, end HP [88,100,100,100,100,100]; no faintCauses. GD prediction (0 faints, 4-6 turns, LUDICOLO alone) exact. **No dial** (easy → unchanged). | PASS |
| D9 | below | PASS |
| D10 | `npm run playtest` "195/195 passed" (191 + 4 new; victory-road-steps-aside-* 4/4) | PASS |

**I6 outputs**: `make check_intent` → "check_intent selftest OK (9 plants, I1-I6 each fail with their own id)" … "I6 OK: DAX keeps TRAINER_PIC_YOUNGSTER under TRAINER_CLASS_COOLTRAINER and his defeat line" / "I1-I6: 6 invariants OK". Real plant (scene_trainer_parties.h DAX row .trainerPic → TRAINER_PIC_COOLTRAINER_M): "FAIL I6 [SCENE_TRAINER_DAX] row in src/data/scene_trainer_parties.h no longer has .trainerPic = TRAINER_PIC_YOUNGSTER" + "make: *** [Makefile:320: check_intent] Error 1"; reverted → "I1-I6: 6 invariants OK". Also planted "…one!" in the defeat text → "FAIL I6 data/maps/VictoryRoad_B1F/scripts.inc lost the defeat line .string "you had. Just not this one.$"", reverted.

**Validator outputs (C414)**: "check_scene_trainers: OK (3 scene rows: TEST_A, TEST_B, DAX; 1 allowlisted direct reader(s); 10 identity-allowlisted reader(s))"; "check_coord_triggers: OK (12 var-0 triggers scanned, 445 immediate map-script roots scanned (10 allowlisted), 0 blocking)"; "check_text_width: 3 text block(s) checked; widest line 139px"; "flags: 1554 parsed, 0 duplicates, free pool 132" / "check_flag_values: OK"; check_bosses "COLLISIONS: 0"; "check_memory: M1 25 tags, M2 38 claims, M3 220 refs (16 allowlisted), M4 2 gated files: OK"; `make -k check_all` → "=== All validation checks passed ==="; `npm test` "Tests 554 passed (554)"; `npm run build:check` clean. No src/emulator change.

## Index row
C414: scripts/trainer_configs/scene_dax.json (new); include/constants/scene_trainers.h; src/data/scene_trainer_parties.h; include/constants/flags.h; data/maps/VictoryRoad_B1F/map.json; data/maps/VictoryRoad_B1F/scripts.inc; scripts/check_intent.cjs; playtests/victory-road-dax-first.json, -whiteout.json, -then-scene-fixture.json, -prepared.json (new). Memory: strategy-notes.md, claims.json, completed-work.md, player-journey-map.md, codebase-facts/trainers-and-slots.md, boss-species-ownership.md.
