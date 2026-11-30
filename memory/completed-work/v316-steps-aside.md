# v3.16 "Steps aside": tile scans and spec evidence (C407 planning) + build record (C408, end of file)

No pokeemerald file changed in C407. The spec lives in strategy-notes.md "v3.16 Steps aside". This file holds the scans behind it. Scratch tools: /tmp/c407/bfs.cjs (player BFS over `map_scan` output that applies collision, MB_IMPASSABLE_* in both directions, MB_JUMP_* ledges, and the elevation rules of event_object_movement.c:7707 IsElevationMismatchAt + :7759 ObjectEventUpdateElevation). It was not committed; tech-debt 406's tracer would replace it.

## C407 scans (collapsed C408; full tables in git history at d649883)
- Player BFS: 1F east one-tile chokepoints 21,28-31 and 33,28-31; none on 1F west after Wally. East reached only via B1F 20,21. Chosen S 21,29 (stairs, e0), A 21,27 (MB_IMPASSABLE_NORTH dead-end), T 21,31 (only link to the 21,32 ladder pocket); no warp/coord/bg/object on any.
- Rule (d): every reference M ≥4 (closest ClawMarkHiker talk tile 20,34, M4/C3, in 1F west behind c1 + elevation). Rejected: 33 stretch (T 33,28 M3 from Edgar sight 33,25), S 21,30 (T on a warp), B1F (boulders), B2F (Surf).
- Engine: var-0 coord triggers run RunScriptImmediately and cannot waitmovement (codebase-facts/maps-and-objects.md); object elevation comes from map.bin and is re-read per tile.
- Planned scaffolder steps 1-2 (walk-path scan, ungated object/trigger/re-entry schema) not built; tech-debt 408.

# C408 build record

## Part A/C: the immediate coord-trigger hang (LIVE BUG, observed in the emulator C408)
**Triage on the unfixed tree** (ROM built from d649883, `npm run playtest -- --filter glimpse`, then `--filter route126-gathering`), run before any script edit:
```
✗ route102-glimpse-first (296 frames) — step 6: text missing "A sharp, metallic clicking echoed"; got []
✗ route102-glimpse-not-started (344 frames) — step 7: walk up: blocked at 23,13 (tile 1 of 1)
✗ route102-glimpse-seen (344 frames) — step 7: walk right: blocked at 23,13 (tile 1 of 1)
✗ route116-glimpse-first (304 frames) — step 6: text missing "A tremor rippled through the ground"; got []
✗ route116-glimpse-seen (352 frames) — step 7: walk left: blocked at 38,14 (tile 1 of 1)
✗ route126-gathering-first (306 frames) — step 6: text missing "The sea churns with movement."; got []
```
The harness does not time out: the step onto the trigger tile lands (the position updates), then the game's main loop spins inside RunScriptImmediately. `talk {start:false}` sees an idle global script context and returns no text, and the next walk is "blocked". failure.png for route102-glimpse-first shows the "ROUTE 102" popup frozen mid-slide, so the frame is stuck. **Every path hangs, including "seen" and "adventure not started"**, because the glimpses start with an unconditional `lock` (Task_FreezePlayer never runs inside the loop). Chain: field_control_avatar.c:886-889 (TRIGGER_RUN_IMMEDIATELY → RunScriptImmediately) → script.c:265-270 (`while (RunScriptCommand(...))`) → event_object_lock.c:20-46 (IsFreezePlayerFinished waits on a task).
**Third live case, not in the C407 suspicion list**: Route126_EventScript_TheGathering (C189, coord 30-32,35, ocean, elevation 0) reached `lockall` with Badge 7 and FLAG_GATHERING_EVENT unset, so every player surfing past Route 126 after Badge 7 froze there. Pre-badge players and repeat visits were safe (the two goto_if lines come before lockall). check_coord_triggers found it, and route126-gathering-first reproduced it.
**Fix**: every one of those 7 coord events now uses `"var": "VAR_TEMP_2", "var_value": "0"`. Route102/116 `*_MigrationGlimpse_End` (every path falls into it) gets `setvar VAR_TEMP_2, 1` before `release`. Route126 sets it on the main path (before releaseall) and in TheGathering_End. Grep C408: VAR_TEMP_2 had no use on Route102 (VAR_TEMP_7 only), Route116 (no VAR_TEMP) or Route126 (VAR_TEMP_1 DiveSpot only), nor in the common scripts they call (FieldNotes_*, AbnormalWeather_*).
**After**: the 5 glimpse and 2 gathering playtests all PASS.
**Route 126 playtests**: the harness cannot surf. A scenario booted on ocean 31,34 puts the player on the surf blob at e1, and steps to other e1 water tiles work. They need VAR_REPEL_STEP_COUNT plus a level-50 lead, because a surf encounter showed up as "blocked".
**Side note (not fixed)**: Route126_EventScript_DiveSpotTrigger (VAR_TEMP_1-gated, so it doesn't hang) does `lock; release; end` without setting VAR_TEMP_1 when neither quest flag is set, so it re-locks the player for a frame on every step onto 10,38. Harmless; tech-debt candidate.

## Part B: check_coord_triggers (scripts/check_coord_triggers.cjs, `make check_coord_triggers`, in check_all)
Before the fix (7 events, not the 4 the plan expected: Route126 was found by the lint):
```
check_coord_triggers: 7 var-0 trigger(s) reach a blocking command (RunScriptImmediately would hang; var-gate them with a VAR_TEMP):
  Route102 22,13 Route102_EventScript_MigrationGlimpse -> lock (data/maps/Route102/scripts.inc:145)
  Route102 23,13 Route102_EventScript_MigrationGlimpse -> lock (data/maps/Route102/scripts.inc:145)
  Route116 38,14 Route116_EventScript_MigrationGlimpse -> lock (data/maps/Route116/scripts.inc:472)
  Route116 39,14 Route116_EventScript_MigrationGlimpse -> lock (data/maps/Route116/scripts.inc:472)
  Route126 30,35 Route126_EventScript_TheGathering -> lockall (data/maps/Route126/scripts.inc:194)
  Route126 31,35 Route126_EventScript_TheGathering -> lockall (data/maps/Route126/scripts.inc:194)
  Route126 32,35 Route126_EventScript_TheGathering -> lockall (data/maps/Route126/scripts.inc:194)
```
After: `check_coord_triggers selftest OK (8 cases)` / `check_coord_triggers: OK (12 var-0 triggers scanned, 0 blocking)`. The 12 are Route119_EventScript_StormTailStep (C383), which only does setweather/doweather (correct use). ALLOWLIST empty; no vanilla var-0 trigger exists.

## Part D: v3.16 build (C408)
- include/constants/flags.h:74 FLAG_UNUSED_0x03C → FLAG_VICTORY_ROAD_CHALLENGER_STEPPED_ASIDE (0x3C). check_flag_values / check_flags (101 custom flags) OK. Next free 0x3D.
- VictoryRoad_1F/map.json: object 12 (appended, existing indices unchanged) LOCALID_VICTORY_ROAD_CHALLENGER WOMAN_5 21,29 e0 **MOVEMENT_TYPE_FACE_UP**, flag 0; coord_event 21,31 e3 VAR_TEMP_1 == 0 → StepsAsideTrigger.
- VictoryRoad_1F/scripts.inc: OnTransition `call_if_set ... StepsAsideMoved` before `end`; new section at the end of the file: StepsAsideMoved / StepsAsideTrigger / StepsAsideTriggerEnd / Challenger / ChallengerTalk / Movement_ChallengerStepsAside (face_down, delay_16, walk_slow_up ×2, face_player) / Text_StepsAside. Wally scripts untouched.
- beats.json row v316-steps-aside (place, stranger, tiles [[21,28,"up"]], 3 labels, 4 playtests, seeFirst); MIN_ROWS 27. check_beats: 27 rows OK; "RM pending: v3.16 has 1 row".
- Scenario boots on the 21,32 ladder tile itself (no warp fires on boot), so no fallback tile was needed.

## S1-S7 verdict (C408, measured on the built ROM)
| | Criterion | Evidence | Verdict |
|---|---|---|---|
| S1 | first walk over T moves her to A facing the player | victory-road-steps-aside-first: expectObject 21,27 facing down, flag true, screenshot steps-aside-after | PASS |
| S2 | player walks through S unobstructed | -walk-through: 21,31 → 21,28 → 23,28; back to 21,31, she stays on 21,27, then 21,30 | PASS |
| S3 | re-entry: she's on A, T silent | -reentry: 21,27 facing down at load; onto T, wait 60, field still CB2_Overworld, then a step to 21,30 | PASS |
| S4 | exactly one box | -talk: expectBoxCount 1, exact text | PASS |
| S5 | no battle; free trainer slots unchanged | -first: no box during the move; -talk: still on 21,28 in CB2_Overworld; check_trainer_slots "1 candidate free slots" (634 TRAINER_MIKE_1) | PASS |
| S6 | existing Victory Road / Wally playtests pass | no Victory Road playtest existed before C408; the Wally-named ones (mauville-half-a-fact-wally-unblocked, checkpoint-mauville-pre-wattson-boot) pass; full suite 183/183 | PASS (vacuous for VR itself) |
| S7 | see-first screenshot shows her on S before T | -first: wait 240, screenshot steps-aside-before, expectObject 21,29 facing up | PASS |

## Retrospective (C410, folded from the old C411 row)
| | Verdict | Playtest (C408 verdict) |
|---|---|---|
| S1 | PASS | victory-road-steps-aside-first |
| S2 | PASS | victory-road-steps-aside-walk-through |
| S3 | PASS | victory-road-steps-aside-reentry |
| S4 | PASS | victory-road-steps-aside-talk |
| S5 | PASS | -first + -talk (no battle); C410 check_trainer_slots reads 0 free, spent by the C409 scene trainer, not by v3.16 |
| S6 | PASS (vacuous for VR) | full suite (183/183 at C408); the four above are now the VR coverage |
| S7 | PASS | victory-road-steps-aside-first (screenshot steps-aside-before) |

**Hypothesis**: human-only; miss signals in playtest-checklist.md (step 16b); no tester report as of C410. v3.16 is **CLOSED as built**. Creative 407 (the reprise) stays pending: its precondition is human evidence.

## C408 verification
- Full suite: `183/183 passed` (172 + 5 glimpse + 2 gathering + 4 steps-aside). · `make -k check_all`: `=== All validation checks passed ===` (after updating memory/claims.json next-free-flag → 0x03D, plus a new steps-aside-flag claim). · `npm run build:check` clean; `npm test` 549/549. No src/emulator change.

## Index row (C408)
Files: data/maps/Route102/{map.json,scripts.inc}, data/maps/Route116/{map.json,scripts.inc}, data/maps/Route126/{map.json,scripts.inc}, data/maps/VictoryRoad_1F/{map.json,scripts.inc}, include/constants/flags.h (0x3C), scripts/beats.json, scripts/lib/beats.cjs (MIN_ROWS 27), scripts/check_coord_triggers.cjs (new), Makefile (check_coord_triggers + check_all), memory/claims.json, playtests (new): route102-glimpse-first / -seen / -not-started, route116-glimpse-first / -seen, route126-gathering-first / -seen, victory-road-steps-aside-first / -walk-through / -reentry / -talk.
