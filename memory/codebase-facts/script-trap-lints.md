# Script-trap lints (C411, C419)

Current state of the script-trap lints: C411's IMMEDIATE pass and check_intent, plus C419's ON_FRAME pass. Index: [lints.md](lints.md). `check_coord_triggers` (C408 var-0 trigger pass) is described there; this file holds its C411 additions and `check_intent`.

## check_coord_triggers additions (C411)
- **BLOCKING set** (C411 additions): waitdooranim, waitfieldeffect, fadescreenswapbuffers, fadescreenspeed, waitmoncry.
- **Macros.** A line naming a macro from asm/macros/event_macros.inc is judged by the macro's body (`parseMacros`):
    - a body with a blocking command is a hit, printed as `lock in macro M`;
    - a body whose last command is end/return stops the walk.
    - C411 needed this for MeteorFalls_B1F_2R: `EventMacro_StaticDenTryRemove` ends in `return`. Without it, the walk fell through into the next label's `lock`.

## IMMEDIATE pass
- **IMMEDIATE pass** (C411, same file, same walker): checks the map-header scripts that run through RunScriptImmediately with no frame passing.
  - **What runs immediately** (src/script.c): MapHeaderRunScriptType for ON_LOAD, ON_TRANSITION, ON_RESUME, ON_RETURN_TO_FIELD and ON_DIVE_WARP, plus TryRunOnWarpIntoMapScript, which runs each `map_script_2` row of the ON_WARP_INTO_MAP_TABLE. ON_FRAME_TABLE is the only global-context type (ScriptContext_SetupScript), so it is skipped.
  - **Roots** come from each map's `*_MapScripts::` table (`immediateRoots`). The error format is `IMMEDIATE <Map> <TYPE> <root> -> <cmd> (file:line)`, where TYPE ON_WARP_INTO marks a table row.
  - **IMMEDIATE_ALLOWLIST** is keyed `"<Map> <TYPE> <root>"`, and a stale entry fails. It holds 10 vanilla roots, all safe in practice because of how each command's handler returns:
    - 5 frontier/tent battle-room ON_WARP_INTO rows and TrainerHill_Entrance ON_RESUME use `applymovement`. ScrCmd_applymovement returns FALSE without waiting.
    - PyramidFloor/Top ON_RESUME use `warpsilent`. It returns TRUE after DoDiveWarp, and the immediate loop just goes on.
    - ContestHall ON_TRANSITION uses `waitstate` (wireless contests only). ScrCmd_waitstate stops the GLOBAL context and returns TRUE.
    - PetalburgCity_Gym ON_LOAD reaches `waitstate` statically, but it is unreachable: VAR_0x8005 is 1 on that path.
  - **Hack hits: 0.** No hack-added immediate script waits.
  - **Gotcha:** `delay` in the immediate context doesn't hang. RunPauseTimer counts down once per loop pass, so it is silently a no-op. The intended wait never happens, and that is still a bug.
  - **Output** (C411): `check_coord_triggers: OK (12 var-0 triggers scanned, 445 immediate map-script roots scanned (10 allowlisted), 0 blocking)`. Fewer than MIN_IMMEDIATE_ROOTS (100) roots fails as a parser failure.
  - **Selftest** 16/16: the 8 C408 cases, plus 8 IMMEDIATE cases:
    - ON_TRANSITION → call → msgbox (exactly one error);
    - ON_LOAD with metatiles only (PASS);
    - ON_FRAME_TABLE wait (PASS, skipped);
    - ON_WARP_INTO row → delay;
    - macro ending in return (PASS);
    - macro with lock;
    - allowlisted (PASS);
    - stale allowlist.
  - **Planted** C411: `delay 1` in SootopolisCity_Gym_1F_OnTransition gave `IMMEDIATE SootopolisCity_Gym_1F ON_TRANSITION SootopolisCity_Gym_1F_OnTransition -> delay (data/maps/SootopolisCity_Gym_1F/scripts.inc:10)` and `make: *** [Makefile:312: check_coord_triggers] Error 1`. After the revert it printed the OK line.

## ON_FRAME pass (C419)
- **Why**: TryRunOnFrameMapScript (src/script.c, called from field_control_avatar.c:150 before player input) runs ScriptContext_SetupScript on the first ON_FRAME_TABLE row whose var == value, on every idle frame. A script that ends with the var unchanged restarts on the next frame and the player is frozen for good (#226, Route118 BirchSecondWaveCall's goto_if_set early-out).
- **Roots** (`onFrameRows`): each map's `*_MapScripts::` `MAP_SCRIPT_ON_FRAME_TABLE` label, every `map_script_2 VAR, VALUE, SCRIPT` row until `.2byte`. 351 rows at C419; fewer than MIN_ONFRAME_ROWS (280) is a parser failure (claims.json onframe-rows-floor).
- **Path rule** (`walkOnFrame`): a DFS per row carrying `advanced` and memoized on (line, advanced, call stack, branch facts).
    - `setvar VAR, N` sets advanced when N != VALUE (numbers are compared numerically) and clears it when N == VALUE. addvar, subvar, copyvar and specialvar VAR set it.
    - Both sides of goto_if_*, call_if_* and case are walked. `call` pushes the return line and `return` pops it. A root-level return counts as an end. Fall-through into the next label is followed, and falling into data (`.string` …) counts as an end.
    - A macro written in script commands (EventMacro_*) ends where its last command does (end or return).
    - A path is fine at end, root return or end of file when advanced is set. It is also fine at a **terminator**: any `warp*` command, `frontier_reset` (LEAVE_CMDS: DoSoftReset_), or a WARP_SPECIALS `special` (empty at C419: no vanilla ON_FRAME row warps by special).
    - **PAIRS** (two-valued branch facts): after a fall-through of `goto_if_eq V, YES`, a following `goto_if_eq V, NO` always jumps. This works for YES/NO, TRUE/FALSE, MALE/FEMALE, set/unset (goto_if_set/unset) and goto_if_ne, and for `case` under `switch V`. Facts last only across consecutive branch lines; any other command clears them. Without this, 7 vanilla ladders with a dead `end` after them were hits.
    - Call depth is capped at 32. A deeper copy is dropped, because its lines were already walked shallower (the BattleTowerMultiBattleRoom AskReadyForOpponents call loop).
- **Error**: `ONFRAME <Map> <VAR>==<VALUE> <SCRIPT> -> end without advancing <VAR> (file:line) via <last label entered>`.
- **ONFRAME_ALLOWLIST** (13 rows, all vanilla, keyed `"<Map> <VAR> <VALUE> <SCRIPT>"`; a stale entry fails; a hack-added row is never allowlisted, fix it):
    - 11 `VAR_TEMP_CHALLENGE_STATUS 0 *_GetChallengeStatus` rows: 8 frontier lobbies (Arena, Dome, Factory, Palace, Pike, PikeThreePathRoom, Pyramid, Tower) and 3 tent lobbies (Fallarbor, Slateport, Verdanturf). `frontier_getstatus` → CallFrontierUtilFunc → GetChallengeStatus (src/frontier_util.c) VarSets the var to 0xFF and then to the saved status, never 0.
    - BattlePyramidLobby `CHALLENGE_STATUS_WON` WonChallenge (PickItemsToKeep) and TrainerHill_Entrance `VAR_TEMP_5 1` EntryTrigger (AskChallengeTrainers) are unreachable: their `end` follows a switch that cases all 3 multichoice options (MULTI_FRONTIER_ITEM_CHOOSE / MULTI_YESNOINFO in src/data/script_menu.h) and MULTI_B_PRESSED.
- **Sweep C419**: the first real run had 25 hits, and a run on vanilla pret/pokeemerald gave the same 25 with the same end labels. Hack hits: Route118 only, fixed before the run. 12 were resolved by walker precision and 13 are allowlisted.
- **Output** (C419): `check_coord_triggers: OK (12 var-0 triggers scanned, 445 immediate map-script roots scanned (10 allowlisted), 351 on-frame rows scanned (13 allowlisted), 0 blocking)`.
- **Selftest** 26/26: the 16 C408/C411 cases (the ON_FRAME "skipped" case now points at I_EventScript_FrameTalk, which advances), plus 10 ON_FRAME cases:
    - flag-only script (exactly one error);
    - goto_if_set early-out to a bare end (#226 shape);
    - setvar on both paths (PASS);
    - setvar inside a called subroutine (PASS);
    - setvar back to the row value (error);
    - YES/NO ladder (PASS);
    - YES-only branch (error);
    - warp (PASS);
    - allowlisted (PASS);
    - stale allowlist.
- **Planted** C419: deleting `setvar VAR_ROUTE118_STATE, 2` under Route118_EventScript_BirchCallEnd gave `ONFRAME Route118 VAR_ROUTE118_STATE==1 Route118_EventScript_BirchSecondWaveCall -> end without advancing VAR_ROUTE118_STATE (data/maps/Route118/scripts.inc:38) via Route118_EventScript_BirchCallEnd` and `make: *** [Makefile:316: check_coord_triggers] Error 1`. After the revert it printed the OK line above.
- **Same core for tech-debt 408b**: var-gated VAR_TEMP_* coord triggers that end without a setvar can reuse `walkOnFrame` (the C411 prototype found 58/150 such paths).

## check_intent
- **`make check_intent`** (C411, scripts/check_intent.cjs, in check_all after check_scene_trainers, before check_memory) enforces strategy-notes "Intent invariants". The prose there stays the source of the reason.
  - **I1:** VictoryRoad_1F_EventScript_StepsAsideMoved keeps `setobjectmovementtype LOCALID_VICTORY_ROAD_CHALLENGER, MOVEMENT_TYPE_FACE_DOWN`, and nothing in that label says faceplayer or MOVEMENT_TYPE_FACE_UP.
  - **I2:** RockDisplayNewest still shows Text_NewestSpaceHoldsTwo, that text says "two", and no other text label in MossdeepCity_StevensHouse/scripts.inc says "two" (word boundary, any case; I2_ALLOW is empty, 0 vanilla hits).
  - **I3:** the OBJ_EVENT_GFX_GRAVE_LANTERN object stays in MtPyre_Summit/map.json (LOCALID_MT_PYRE_SUMMIT_LANTERN, hide flag FLAG_TEMP_1).
    - No `removeobject` of its local id anywhere (its bare index counts on its own map only).
    - `setflag FLAG_TEMP_1` is allowed only in MtPyre_Summit/scripts.inc and only in I3_HIDE_ALLOW: HideStillWarmLantern, the before-theft ON_TRANSITION. The scope is that one file because a temp flag only names objects on its own map.
  - **I4:** the FortreeCity text that says "That peg stays empty now." (found by content: CharmKeeperPegStaysEmpty) is shown by a msgbox/message. No `clearflag FLAG_MOSSDEEP_WREN_GAVE_CHARM` / `FlagClear(FLAG_MOSSDEEP_WREN_GAVE_CHARM)` exists in data/src/include.
  - **I5:** the ROM files (data/, src/, include/; .inc/.s/.c/.h) naming FLAG_LILYCOVE_GLIGAR_DOUBT must equal I5_READERS, 6 files with roles: flags.h, LilycoveCity, Route104, BirchsLab, Route106 (a comment), match_call.c. A new file fails with "I5 new reader of the page-3 doubt flag: <file> (D1: could this answer the '…?')", and a vanished one fails as stale. Playtests and scripts/ are out of scope.
  - **I6** (C414): DAX's self-given title. scripts/trainer_configs/scene_dax.json (read in addition to data/src/include) keeps `"name": "DAX"` + `"pic": "TRAINER_PIC_YOUNGSTER"`; the `[SCENE_TRAINER_DAX]` row in src/data/scene_trainer_parties.h keeps `.trainerPic = TRAINER_PIC_YOUNGSTER`; TRAINER_SCENE's `.trainerClass` in trainers.h stays the COOLTRAINER class; VictoryRoad_B1F/scripts.inc keeps the exact lines `.string "I studied every fight\n"` and `.string "you had. Just not this one.$"`.
  - **Selftest** (9 plants since C414 on copies of the real tree, each diffed against the real result; each must add failures with only its own id): I1 FACE_UP, I1 faceplayer, I2 second "two" text, I3 removeobject, I3 setflag after the theft, I4 clearflag, I5 new reader, I6 row pic and I6 config pic → the Cooltrainer M pic.
    - If a plant's anchor line is gone, the selftest fails only while the real tree passes. Otherwise it prints "skipped" and lets the real run name the failure.
  - **Planted** C411: FACE_DOWN → FACE_UP in VictoryRoad_1F gave `FAIL I1 VictoryRoad_1F_EventScript_StepsAsideMoved no longer has "setobjectmovementtype LOCALID_VICTORY_ROAD_CHALLENGER, MOVEMENT_TYPE_FACE_DOWN" ...`, `FAIL I1 data/maps/VictoryRoad_1F/scripts.inc:261 ...` and `make: *** [Makefile:320: check_intent] Error 1`. After the revert it printed `I1-I5: 5 invariants OK`.
  - **Planted** C414: the DAX row pic → COOLTRAINER_M gave `FAIL I6 [SCENE_TRAINER_DAX] row in src/data/scene_trainer_parties.h no longer has .trainerPic = TRAINER_PIC_YOUNGSTER` + Error 1; reverted → `I1-I6: 6 invariants OK`.
  - **Adding an invariant:** prose in strategy-notes first, then a rule I7 + a plant + a claims.json bump (intent-invariant-count).
