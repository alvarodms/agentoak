#!/usr/bin/env node
'use strict';

// Immediate coord-trigger guard (C408).
//
// A map.json coord_event of type "trigger" with `"var": "0"` is TRIGGER_RUN_IMMEDIATELY
// (include/constants/vars.h). TryRunCoordEventScript (src/field_control_avatar.c) hands
// it to RunScriptImmediately (src/script.c), which loops RunScriptCommand on a private
// context until the script ends: no frame passes, no task runs. Any command that waits
// (lock's freeze task, a message box, a movement, a delay) never finishes, so the game
// freezes on the tile. C408 caught two live ones (Route102 / Route116 migration glimpses).
// The fix is always a var gate: `"var": "VAR_TEMP_n", "var_value": "0"` plus
// `setvar VAR_TEMP_n, 1` on every path, which runs the script in the global context.
//
// For every var-0 trigger this resolves the script label (the map's own scripts.inc first,
// then data/scripts/*.inc and data/event_scripts.s), walks it with fall-through into the
// following labels, and follows goto / call / goto_if_* / call_if_* / case targets
// transitively (visited set). Fails (exit 1) when a reachable line is a BLOCKING command
// or a label cannot be resolved, printing `map x,y label -> cmd (file:line)`.
// Exceptions go in ALLOWLIST ("Map x,y" -> reason); empty at C408.
//
// Second pass (C411), same walker: the map-header scripts that run through
// RunScriptImmediately too (src/script.c MapHeaderRunScriptType: ON_LOAD, ON_TRANSITION,
// ON_RESUME, ON_RETURN_TO_FIELD, ON_DIVE_WARP; TryRunOnWarpIntoMapScript: every
// map_script_2 row of the ON_WARP_INTO_MAP_TABLE). Only ON_FRAME_TABLE runs in the global
// context (ScriptContext_SetupScript) and is skipped. Roots come from each map's
// `<Map>_MapScripts::` table; a reachable BLOCKING command fails as
// `IMMEDIATE <Map> <TYPE> <root> -> <cmd> (file:line)`. Exceptions go in IMMEDIATE_ALLOWLIST
// ("<Map> <TYPE> <root>" -> reason). Fewer than MIN_IMMEDIATE_ROOTS roots = parser failure.
//
// Third pass (C419, #226): ON_FRAME_TABLE rows. TryRunOnFrameMapScript (src/script.c) starts
// the first `map_script_2 VAR, VALUE, SCRIPT` row whose var equals VALUE on every frame the
// field is idle (MapHeaderCheckScriptTable), so a script that ends with VAR still == VALUE
// restarts next frame and the player never gets input back (Route118 BirchSecondWaveCall:
// its goto_if_set early-out ended without a setvar). For each row this runs a path-sensitive
// DFS from SCRIPT carrying `advanced`: set by `setvar VAR, N` (N != VALUE; a setvar back to
// VALUE clears it), addvar / subvar / copyvar / specialvar VAR. Both sides of goto_if_* /
// call_if_* / case are taken; `call` returns to the caller at `return`. A path is fine when it
// reaches end / root-level return / end of file with advanced set, or a warp (warp* commands,
// WARP_SPECIALS), which leaves the map. Otherwise it fails as
// `ONFRAME <Map> <VAR>==<VALUE> <SCRIPT> -> end without advancing <VAR> (file:line) via <label>`.
// Exceptions go in ONFRAME_ALLOWLIST ("<Map> <VAR> <VALUE> <SCRIPT>" -> reason): vanilla rows
// whose var only C code or a special changes. A hack-added row is fixed, never allowlisted.
// Fewer than MIN_ONFRAME_ROWS rows = parser failure.
//
// Fourth pass (C421, tech-debt 408b): var-gated coord triggers. TryStartCoordEventScript
// (src/field_control_avatar.c) runs a trigger on every step onto its tile while VAR == VALUE,
// so a path that ends with VAR unchanged re-runs the script on the next step (a lock; release
// guard re-locks the player each time; Route126 DiveSpotTrigger). Same DFS as the ON_FRAME
// pass, plus: `applymovement` / `applywaitmovement` of OBJ_EVENT_ID_PLAYER / LOCALID_PLAYER counts
// as advancing (the player was moved; a later setvar back to VALUE still clears it). Fails as
// `REFIRE <Map> <x>,<y> <VAR>==<VALUE> <SCRIPT> -> end without advancing <VAR> or moving the
// player (file:line) via <label>`. REFIRE_ALLOWLIST ("<Map> <x>,<y> <VAR> <VALUE> <SCRIPT>")
// holds vanilla hits only (same key and end label in pret/pokeemerald); REFIRE_KNOWN_ISSUES
// holds hack triggers that need more than a setvar ({why, target}: a warning until the target
// cycle, then an error; scripts/lib/current_cycle.cjs). Fewer than MIN_COORD_ROWS = parser
// failure. `"var": "TRIGGER_RUN_IMMEDIATELY"` is var 0 (first pass), not var-gated.
// sceneKeys() exports every coord-trigger + ON_FRAME key for check_playtest R7.
//
// Usage: node scripts/check_coord_triggers.cjs [--selftest | --hits]   (--hits: re-fire hits as JSON, for a vanilla diff)
//        (run by `make check_coord_triggers`, part of `make check_all`)

const fs = require('fs');
const path = require('path');
const { currentCycle, expired } = require('./lib/current_cycle.cjs');

const ROOT = path.join(__dirname, '..');
const MAPS_DIR = path.join(ROOT, 'data/maps');
const MACROS = path.join(ROOT, 'asm/macros/event_macros.inc');
const COMMON = [path.join(ROOT, 'data/event_scripts.s')].concat(
  fs.readdirSync(path.join(ROOT, 'data/scripts')).filter((f) => f.endsWith('.inc')).sort().map((f) => path.join(ROOT, 'data/scripts', f)),
);

const BLOCKING = new Set(['lock', 'lockall', 'msgbox', 'message', 'waitmessage', 'waitbuttonpress', 'applymovement', 'waitmovement', 'delay', 'waitstate', 'waitse', 'waitfanfare', 'fadescreen', 'yesnobox', 'waitdooranim', 'waitfieldeffect', 'fadescreenswapbuffers', 'fadescreenspeed', 'waitmoncry']);
const BLOCKING_PREFIX = ['multichoice', 'trainerbattle', 'warp'];
// Lines after which execution does not fall through to the next line.
const TERMINAL = new Set(['end', 'return', 'goto', 'step_end', 'releaseall_end']);

// `"var": "0"` or its name TRIGGER_RUN_IMMEDIATELY (include/constants/vars.h; vanilla writes the
// name in 36 map.json rows, which the var-0 pass skipped until C421).
const isVar0 = (ev) => ['0', 'TRIGGER_RUN_IMMEDIATELY'].includes(String(ev.var));

// "Map x,y" -> reason. Inspect each before adding; every entry must still match a var-0 trigger.
const ALLOWLIST = {};

// map_script types that run through RunScriptImmediately (ON_FRAME_TABLE is not one).
const IMMEDIATE_TYPES = new Set(['ON_LOAD', 'ON_TRANSITION', 'ON_RESUME', 'ON_RETURN_TO_FIELD', 'ON_DIVE_WARP']);
const WARP_INTO_TABLE = 'ON_WARP_INTO_MAP_TABLE';
const MIN_IMMEDIATE_ROOTS = 100;

const MOVE = 'vanilla; ScrCmd_applymovement (src/scrcmd.c) starts the movement and returns FALSE without waiting (waitmovement is what waits), so the immediate loop goes on';
const WARP = 'vanilla; ScrCmd_warpsilent (src/scrcmd.c) returns TRUE after DoDiveWarp, which RunScriptImmediately reads as "run the next command"; the warp itself runs on later frames';
const WAIT = 'ScrCmd_waitstate (src/scrcmd.c) calls ScriptContext_Stop (the GLOBAL context) and returns TRUE, so the immediate loop goes on';
// "<Map> <TYPE> <root>" -> reason. Inspect each hit first; every entry must still be a blocking root.
const IMMEDIATE_ALLOWLIST = {
  'BattleFrontier_BattleArenaBattleRoom ON_WARP_INTO BattleFrontier_BattleArenaBattleRoom_EventScript_SetUpRoomObjects': MOVE,
  'BattleFrontier_BattleDomeBattleRoom ON_WARP_INTO BattleFrontier_BattleDomeBattleRoom_EventScript_SetUpObjects': MOVE,
  'BattleFrontier_BattlePalaceBattleRoom ON_WARP_INTO BattleFrontier_BattlePalaceBattleRoom_EventScript_SetUpRoomObjects': MOVE,
  'BattleFrontier_BattleTowerBattleRoom ON_WARP_INTO BattleFrontier_BattleTowerBattleRoom_EventScript_SetUpObjects': MOVE,
  'VerdanturfTown_BattleTentBattleRoom ON_WARP_INTO VerdanturfTown_BattleTentBattleRoom_EventScript_SetUpObjects': MOVE,
  'TrainerHill_Entrance ON_RESUME TrainerHill_Entrance_OnResume': MOVE,
  'BattleFrontier_BattlePyramidFloor ON_RESUME BattleFrontier_BattlePyramidFloor_OnResume': WARP,
  'BattleFrontier_BattlePyramidTop ON_RESUME BattleFrontier_BattlePyramidTop_OnResume': WARP,
  'ContestHall ON_TRANSITION ContestHall_OnTransition': `vanilla, wireless link contests only (ContestHall_EventScript_TryWaitForLink); ${WAIT}`,
  'PetalburgCity_Gym ON_LOAD PetalburgCity_Gym_OnLoad': `vanilla and unreachable: both ON_LOAD paths setvar VAR_0x8005, 1 before the door calls, and SlideOpenRoomDoors is call_if_eq VAR_0x8005, 0; ${WAIT}`,
};

// ON_FRAME pass (C419). Fewer rows than this means the table parser broke.
const MIN_ONFRAME_ROWS = 280;
// `special X` that leaves the map: a path reaching one is done (the row's map is gone).
const WARP_SPECIALS = new Set([]);
// Commands besides warp* after which the row's map is gone: frontier_reset is
// CallFrontierUtilFunc -> DoSoftReset_ (src/frontier_util.c), the frontier "pause" exit.
const LEAVE_CMDS = new Set(['frontier_reset']);
// Two-valued results: after a path falls through `goto_if_eq V, a`, a following
// `goto_if_eq V, b` (b the other value) always jumps, so its fall-through is dead. Only branch
// lines may sit between them (any other command could rewrite V). goto_if_set/unset F is the
// same with the pair set/unset. Without this the vanilla YES/NO and MALE/FEMALE ladders
// (`goto_if_eq YES ... goto_if_eq NO ... end`) read as reachable ends.
const PAIRS = [['YES', 'NO'], ['TRUE', 'FALSE'], ['MALE', 'FEMALE'], ['set', 'unset']];
const other = (v) => (PAIRS.find((p) => p.includes(v)) || []).find((x) => x !== v);
const STATUS = 'vanilla; frontier_getstatus is CallFrontierUtilFunc -> GetChallengeStatus (src/frontier_util.c), which VarSets VAR_TEMP_CHALLENGE_STATUS to 0xFF first and then to the saved status (never 0)';
const MENU3 = 'vanilla and unreachable: the `end` after the switch follows a multichoice whose 3 options (src/data/script_menu.h) and MULTI_B_PRESSED are all cased';
// "<Map> <VAR> <VALUE> <SCRIPT>" -> reason. Vanilla only, each naming what changes the var.
const ONFRAME_ALLOWLIST = {
  'BattleFrontier_BattleArenaLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleArenaLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattleDomeLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleDomeLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattleFactoryLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleFactoryLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePalaceLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePalaceLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePikeLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePikeLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePikeThreePathRoom VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePikeThreePathRoom_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePyramidLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattlePyramidLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattleTowerLobby VAR_TEMP_CHALLENGE_STATUS 0 BattleFrontier_BattleTowerLobby_EventScript_GetChallengeStatus': STATUS,
  'FallarborTown_BattleTentLobby VAR_TEMP_CHALLENGE_STATUS 0 FallarborTown_BattleTentLobby_EventScript_GetChallengeStatus': STATUS,
  'SlateportCity_BattleTentLobby VAR_TEMP_CHALLENGE_STATUS 0 SlateportCity_BattleTentLobby_EventScript_GetChallengeStatus': STATUS,
  'VerdanturfTown_BattleTentLobby VAR_TEMP_CHALLENGE_STATUS 0 VerdanturfTown_BattleTentLobby_EventScript_GetChallengeStatus': STATUS,
  'BattleFrontier_BattlePyramidLobby VAR_TEMP_CHALLENGE_STATUS CHALLENGE_STATUS_WON BattleFrontier_BattlePyramidLobby_EventScript_WonChallenge': `${MENU3} (PickItemsToKeep, MULTI_FRONTIER_ITEM_CHOOSE)`,
  'TrainerHill_Entrance VAR_TEMP_5 1 TrainerHill_Entrance_EventScript_EntryTrigger': `${MENU3} (AskChallengeTrainers, MULTI_YESNOINFO)`,
};

// Re-fire pass (C421). Fewer var-gated coord triggers than this means the map.json scan broke.
const MIN_COORD_ROWS = 239; // C421: floor(0.8 x 299)
// `applymovement <one of these>, ...` moves the player off a coord trigger's tile.
const PLAYER_IDS = new Set(['OBJ_EVENT_ID_PLAYER', 'LOCALID_PLAYER']);
// "<Map> <x>,<y> <VAR> <VALUE> <SCRIPT>" -> reason. Vanilla only (pret/pokeemerald gives the same
// hit with the same end label); a hack-added trigger is fixed or goes in REFIRE_KNOWN_ISSUES.
const CABLE = 'vanilla: cable-club seat spot; special ColosseumPlayerSpotTriggered / PlayerEnteredTradeSeat / RecordMixingPlayerSpotTriggered + waitstate hand the player to the link code';
const PIKE = 'vanilla: Battle Pike room exit; every room-type/final-room branch warps, the bare end after them is unreachable';
const SWITCH = 'vanilla: gym floor switch re-fires by design (each step onto it toggles the barriers)';
const SPIN = 'vanilla: gym floor spin switch re-fires by design';
const CYCLING = 'vanilla: the end after the 0-10 score switch is unreachable (every case reaches EndChallenge)';
const STARTER = 'vanilla: the end after the VAR_STARTER_MON 0/1/2 switch is unreachable';
const BUTTON = 'vanilla: Trick House button re-fires by design (each press toggles the doors)';
const PUSH = 'vanilla: one of the four call_if_eq VAR_0x8004 callees always pushes the player back (applymovement LOCALID_PLAYER); the walker cannot tell';
const REFIRE_ALLOWLIST = {
  'BattleColosseum_2P 3,5 VAR_TEMP_0 0 EventScript_BattleColosseum_2P_PlayerSpot0': CABLE,
  'BattleColosseum_2P 10,5 VAR_TEMP_0 0 EventScript_BattleColosseum_2P_PlayerSpot1': CABLE,
  'BattleColosseum_4P 3,4 VAR_TEMP_0 0 EventScript_BattleColosseum_4P_PlayerSpot0': CABLE,
  'BattleColosseum_4P 3,6 VAR_TEMP_0 0 EventScript_BattleColosseum_4P_PlayerSpot2': CABLE,
  'BattleColosseum_4P 10,4 VAR_TEMP_0 0 EventScript_BattleColosseum_4P_PlayerSpot1': CABLE,
  'BattleColosseum_4P 10,6 VAR_TEMP_0 0 EventScript_BattleColosseum_4P_PlayerSpot3': CABLE,
  'BattleFrontier_BattlePikeRoomNormal 4,3 VAR_TEMP_1 0 BattleFrontier_BattlePikeRoomNormal_EventScript_Exit': PIKE,
  'BattleFrontier_BattlePikeRoomWildMons 4,3 VAR_TEMP_1 0 BattleFrontier_BattlePikeRoomWildMons_EventScript_Exit': PIKE,
  'BattleFrontier_BattlePikeThreePathRoom 2,3 VAR_TEMP_1 0 BattleFrontier_BattlePikeThreePathRoom_EventScript_LeftRoomWarp': PIKE,
  'BattleFrontier_BattlePikeThreePathRoom 6,3 VAR_TEMP_1 0 BattleFrontier_BattlePikeThreePathRoom_EventScript_CenterRoomWarp': PIKE,
  'BattleFrontier_BattlePikeThreePathRoom 10,3 VAR_TEMP_1 0 BattleFrontier_BattlePikeThreePathRoom_EventScript_RightRoomWarp': PIKE,
  'MauvilleCity_Gym 4,12 VAR_TEMP_0 0 MauvilleCity_Gym_EventScript_Switch2': SWITCH,
  'MauvilleCity_Gym 3,9 VAR_TEMP_0 0 MauvilleCity_Gym_EventScript_Switch3': SWITCH,
  'MauvilleCity_Gym 0,15 VAR_TEMP_0 0 MauvilleCity_Gym_EventScript_Switch1': SWITCH,
  'MauvilleCity_Gym 8,9 VAR_TEMP_0 0 MauvilleCity_Gym_EventScript_Switch4': SWITCH,
  'MossdeepCity_Gym 2,21 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_YellowFloorSwitch': SPIN,
  'MossdeepCity_Gym 8,10 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_BlueFloorSwitch': SPIN,
  'MossdeepCity_Gym 6,7 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_BlueFloorSwitch': SPIN,
  'MossdeepCity_Gym 15,34 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_GreenFloorSwitch': SPIN,
  'MossdeepCity_Gym 23,24 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_PurpleFloorSwitch': SPIN,
  'MossdeepCity_Gym 23,21 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_PurpleFloorSwitch': SPIN,
  'MossdeepCity_Gym 8,6 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_RedFloorSwitch': SPIN,
  'MossdeepCity_Gym 3,30 VAR_TEMP_1 0 MossdeepCity_Gym_EventScript_YellowFloorSwitch': SPIN,
  'RecordCorner 6,4 VAR_TEMP_0 0 EventScript_RecordCenter_Spot0': CABLE,
  'RecordCorner 6,6 VAR_TEMP_0 0 EventScript_RecordCenter_Spot2': CABLE,
  'RecordCorner 13,4 VAR_TEMP_0 0 EventScript_RecordCenter_Spot1': CABLE,
  'RecordCorner 13,6 VAR_TEMP_0 0 EventScript_RecordCenter_Spot3': CABLE,
  'Route110 28,92 VAR_CYCLING_CHALLENGE_STATE 2 Route110_EventScript_CyclingChallengeEnd': CYCLING,
  'Route110 29,92 VAR_CYCLING_CHALLENGE_STATE 2 Route110_EventScript_CyclingChallengeEnd': CYCLING,
  'Route110 33,56 VAR_ROUTE110_STATE 0 Route110_EventScript_RivalTrigger1': STARTER,
  'Route110 34,56 VAR_ROUTE110_STATE 0 Route110_EventScript_RivalTrigger2': STARTER,
  'Route110 35,56 VAR_ROUTE110_STATE 0 Route110_EventScript_RivalTrigger3': STARTER,
  'Route110_TrickHousePuzzle3 4,14 VAR_TEMP_1 0 Route110_TrickHousePuzzle3_EventScript_Button1': BUTTON,
  'Route110_TrickHousePuzzle3 3,11 VAR_TEMP_2 0 Route110_TrickHousePuzzle3_EventScript_Button2': BUTTON,
  'Route110_TrickHousePuzzle3 12,5 VAR_TEMP_3 0 Route110_TrickHousePuzzle3_EventScript_Button3': BUTTON,
  'Route110_TrickHousePuzzle3 8,2 VAR_TEMP_4 0 Route110_TrickHousePuzzle3_EventScript_Button4': BUTTON,
  'Route110_TrickHousePuzzle7 8,19 VAR_TEMP_1 0 Route110_TrickHousePuzzle7_EventScript_YellowButton': BUTTON,
  'Route110_TrickHousePuzzle7 0,14 VAR_TEMP_1 0 Route110_TrickHousePuzzle7_EventScript_BlueButton': BUTTON,
  'Route110_TrickHousePuzzle7 6,6 VAR_TEMP_1 0 Route110_TrickHousePuzzle7_EventScript_GreenButton': BUTTON,
  'Route110_TrickHousePuzzle7 9,7 VAR_TEMP_1 0 Route110_TrickHousePuzzle7_EventScript_PurpleButton': BUTTON,
  'Route111 11,61 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerDown': PUSH,
  'Route111 12,61 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerDown': PUSH,
  'Route111 13,61 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerDown': PUSH,
  'Route111 12,44 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerLeft': PUSH,
  'Route111 13,43 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerLeft': PUSH,
  'Route111 14,42 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerLeft': PUSH,
  'Route111 16,40 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerLeft': PUSH,
  'Route111 14,61 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerDown': PUSH,
  'Route111 17,39 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerLeft': PUSH,
  'Route111 18,38 VAR_TEMP_3 0 Route111_EventScript_ViciousSandstormTriggerLeft': PUSH,
  'TradeCenter 4,5 VAR_TEMP_0 0 EventScript_TradeCenter_Chair0': CABLE,
  'TradeCenter 7,5 VAR_TEMP_0 0 EventScript_TradeCenter_Chair1': CABLE,
};
// Same key -> {why, target: 'C<n>'}: a hack trigger whose gate var is persistent, so a setvar on
// the no-op path would disable it for good. Warning only; fails once target <= the current cycle.
const REFIRE_KNOWN_ISSUES = {
  'MeteorFalls_1F_1R 9,16 VAR_METEOR_FALLS_STATE 1 MeteorFalls_1F_1R_EventScript_ColonySighting': { why: 'persistent VAR_METEOR_FALLS_STATE: the one-shot early-out (goto_if_set FLAG_METEOR_FALLS_COLONY_EVENT / missing prerequisite) ends without advancing it, so every later step onto the tile re-runs the guard; advance VAR_METEOR_FALLS_STATE where FLAG_METEOR_FALLS_COLONY_EVENT is set, then delete this row', target: 'C422' },
  'MeteorFalls_1F_1R 10,16 VAR_METEOR_FALLS_STATE 1 MeteorFalls_1F_1R_EventScript_ColonySighting': { why: 'same as 9,16', target: 'C422' },
  'PetalburgWoods 15,28 VAR_PETALBURG_WOODS_STATE 0 PetalburgWoods_EventScript_MigrationSighting': { why: 'persistent VAR_PETALBURG_WOODS_STATE: the one-shot early-out (goto_if_set FLAG_MIGRATION_PETALBURG_WOODS / missing prerequisite) ends without advancing it, so every later step onto the tile re-runs the guard; advance VAR_PETALBURG_WOODS_STATE where FLAG_MIGRATION_PETALBURG_WOODS is set, then delete this row', target: 'C422' },
  'PetalburgWoods 16,28 VAR_PETALBURG_WOODS_STATE 0 PetalburgWoods_EventScript_MigrationSighting': { why: 'same as 15,28', target: 'C422' },
  'Route101 10,12 VAR_ROUTE101_STATE 3 Route101_EventScript_MigrationGlimpse': { why: 'persistent VAR_ROUTE101_STATE: the one-shot early-out (goto_if_set FLAG_MIGRATION_GLIMPSE_ROUTE101 / missing prerequisite) ends without advancing it, so every later step onto the tile re-runs the guard; advance VAR_ROUTE101_STATE where FLAG_MIGRATION_GLIMPSE_ROUTE101 is set, then delete this row (its early-out runs lock; release on every step: a gate var of its own is the likely fix)', target: 'C422' },
  'Route101 11,12 VAR_ROUTE101_STATE 3 Route101_EventScript_MigrationGlimpse': { why: 'same as 10,12', target: 'C422' },
  'Route104 22,62 VAR_ROUTE104_STATE 0 Route104_EventScript_MigrationGlimpse': { why: 'persistent VAR_ROUTE104_STATE: the one-shot early-out (goto_if_set FLAG_MIGRATION_GLIMPSE_ROUTE104 / missing prerequisite) ends without advancing it, so every later step onto the tile re-runs the guard; advance VAR_ROUTE104_STATE where FLAG_MIGRATION_GLIMPSE_ROUTE104 is set, then delete this row (lock; release on every step; vanilla Route104 scenes also read this var)', target: 'C422' },
  'Route104 23,62 VAR_ROUTE104_STATE 0 Route104_EventScript_MigrationGlimpse': { why: 'same as 22,62', target: 'C422' },
  'Route119 27,26 VAR_WEATHER_INSTITUTE_STATE 2 Route119_EventScript_MigrationSighting': { why: 'persistent VAR_WEATHER_INSTITUTE_STATE: the one-shot early-out (goto_if_set FLAG_ROUTE119_MIGRATION_EVENT / missing prerequisite) ends without advancing it, so every later step onto the tile re-runs the guard; advance VAR_WEATHER_INSTITUTE_STATE where FLAG_ROUTE119_MIGRATION_EVENT is set, then delete this row (vanilla Weather Institute var: give the storm tail a gate var of its own)', target: 'C422' },
  'Route119 28,26 VAR_WEATHER_INSTITUTE_STATE 2 Route119_EventScript_MigrationSighting': { why: 'same as 27,26', target: 'C422' },
  'Route126 10,38 VAR_TEMP_1 0 Route126_EventScript_DiveSpotTrigger': { why: 'VAR_TEMP_1, but FLAG_QUEST_FOG_STARTED is set on this map (the warm swimmer, Route126/scripts.inc), so a setvar on the no-quest path would mute the dive spot for the rest of the visit; fix = that setvar plus `setvar VAR_TEMP_1, 0` where the swimmer sets the flag (lock; release per step today)', target: 'C422' },
  'SkyPillar_Top 14,9 VAR_TEMP_1 0 SkyPillar_Top_EventScript_CosmicArrival': { why: 'VAR_TEMP_1, but FLAG_DEFEATED_RAYQUAZA is set on this map (the Rayquaza battle, no warp after it), so a setvar on the guard path would hold Deoxys back until the next visit; fix = that setvar plus `setvar VAR_TEMP_1, 0` after each setflag FLAG_DEFEATED_RAYQUAZA (silent guard, no lock, today)', target: 'C422' },
};

const isBlocking = (cmd) => BLOCKING.has(cmd) || BLOCKING_PREFIX.some((p) => cmd.startsWith(p));

// text -> { labels: Map(label -> line index), lines: [{cmd, args, raw}] }
function parseScript(text) {
  const labels = new Map();
  const lines = [];
  text.split('\n').forEach((raw, i) => {
    const code = raw.replace(/@.*$/, '').replace(/\/\/.*$/, '').trim();
    const lm = code.match(/^([A-Za-z_][\w]*)::?(.*)$/);
    let rest = code;
    if (lm) {
      labels.set(lm[1], i);
      rest = lm[2].trim();
    }
    const cm = rest.match(/^([.\w]+)\s*(.*)$/);
    lines.push(cm ? { cmd: cm[1], args: cm[2].split(',').map((a) => a.trim()).filter(Boolean), line: i + 1 } : { cmd: '', args: [], line: i + 1 });
  });
  return { labels, lines };
}

// asm/macros/event_macros.inc text -> Map(name -> {blocking: first blocking cmd or null,
// terminal: the body's last command ends the script}). A script line naming one of these
// macros is judged by its body (EventMacro_StaticDenTryRemove ends in `return`, C411).
function parseMacros(text) {
  const macros = new Map();
  let cur = null;
  for (const raw of text.split('\n')) {
    const code = raw.replace(/@.*$/, '').trim();
    const mm = code.match(/^\.macro\s+(\w+)/);
    if (mm) {
      cur = { name: mm[1], blocking: null, last: '' };
      continue;
    }
    if (!cur) continue;
    if (code === '.endm') {
      macros.set(cur.name, { blocking: cur.blocking, terminal: TERMINAL.has(cur.last), last: cur.last });
      cur = null;
      continue;
    }
    const cm = code.match(/^([.\w]+)/);
    if (!cm || cm[1].startsWith('.L')) continue;
    cur.last = cm[1];
    if (!cur.blocking && isBlocking(cm[1])) cur.blocking = cm[1];
  }
  return macros;
}

// Branch targets of one line (labels only; constants are filtered by the resolver).
function targets(l) {
  if (l.cmd === 'goto' || l.cmd === 'call') return l.args.slice(0, 1);
  if (/^(goto|call)_if/.test(l.cmd) || l.cmd === 'case') return l.args.slice(-1);
  return [];
}

// inputs: { maps: [{name, json, scripts: text}], common: [{file, text}] }
// -> { errors: [string], scanned: number }
function check(inputs, allowlist = ALLOWLIST, immediateAllow = IMMEDIATE_ALLOWLIST, onFrameAllow = ONFRAME_ALLOWLIST, refireAllow = REFIRE_ALLOWLIST, refireKnown = REFIRE_KNOWN_ISSUES, cycle = null) {
  const files = [];
  const index = new Map(); // label -> {file index, line index}; map files first, then common
  const addFile = (file, text) => {
    const parsed = parseScript(text);
    files.push({ file, ...parsed });
    return files.length - 1;
  };
  const mapFile = new Map();
  for (const m of inputs.maps) if (m.scripts !== undefined) mapFile.set(m.name, addFile(`data/maps/${m.name}/scripts.inc`, m.scripts));
  const commonIdx = inputs.common.map((c) => addFile(c.file, c.text));
  for (const fi of commonIdx) for (const [label, li] of files[fi].labels) if (!index.has(label)) index.set(label, { fi, li });
  const resolve = (label, mapName) => {
    const own = mapFile.get(mapName);
    if (own !== undefined && files[own].labels.has(label)) return { fi: own, li: files[own].labels.get(label) };
    if (index.has(label)) return index.get(label);
    for (const [name, fi] of mapFile) if (name !== mapName && files[fi].labels.has(label)) return { fi, li: files[fi].labels.get(label) };
    return null;
  };

  const macros = parseMacros(inputs.macros || '');
  // First blocking command (or unresolved label) reachable from `label`, or null.
  const walk = (label, mapName) => {
    const start = resolve(label, mapName);
    if (!start) return `unresolved label ${label}`;
    let hit = null;
    const visited = new Set();
    const queue = [start];
    while (queue.length && !hit) {
      const { fi, li } = queue.shift();
      const f = files[fi];
      for (let i = li; i < f.lines.length; i++) {
        const k = `${fi}:${i}`;
        if (visited.has(k)) break;
        visited.add(k);
        const l = f.lines[i];
        if (!l.cmd) continue;
        if (isBlocking(l.cmd)) {
          hit = `${l.cmd} (${f.file}:${l.line})`;
          break;
        }
        const macro = macros.get(l.cmd);
        if (macro && macro.blocking) {
          hit = `${macro.blocking} in macro ${l.cmd} (${f.file}:${l.line})`;
          break;
        }
        if (macro && macro.terminal) break;
        for (const t of targets(l)) {
          if (!/^[A-Za-z_]\w*$/.test(t)) continue;
          const r = resolve(t, mapName);
          if (r) queue.push(r);
          else {
            hit = `unresolved label ${t} (${f.file}:${l.line})`;
            break;
          }
        }
        if (hit || TERMINAL.has(l.cmd)) break;
      }
    }
    return hit;
  };

  const errors = [];
  const usedAllow = new Set();
  let scanned = 0;
  for (const m of inputs.maps) {
    for (const ev of m.json.coord_events || []) {
      if (ev.type !== 'trigger' || !isVar0(ev)) continue;
      scanned++;
      const key = `${m.name} ${ev.x},${ev.y}`;
      const hit = walk(ev.script, m.name);
      if (!hit) continue;
      if (allowlist[key]) {
        usedAllow.add(key);
        continue;
      }
      errors.push(`${key} ${ev.script} -> ${hit}`);
    }
  }
  for (const key of Object.keys(allowlist)) if (!usedAllow.has(key)) errors.push(`stale ALLOWLIST entry ${key}: no blocking var-0 trigger there`);

  // Second pass: immediate map-header scripts.
  let roots = 0;
  const usedImm = new Set();
  for (const m of inputs.maps) {
    const own = mapFile.get(m.name);
    if (own === undefined) continue;
    for (const { type, root } of immediateRoots(files[own])) {
      roots++;
      const key = `${m.name} ${type} ${root}`;
      const hit = walk(root, m.name);
      if (!hit) continue;
      if (immediateAllow[key]) {
        usedImm.add(key);
        continue;
      }
      errors.push(`IMMEDIATE ${key} -> ${hit}`);
    }
  }
  for (const key of Object.keys(immediateAllow)) if (!usedImm.has(key)) errors.push(`stale IMMEDIATE_ALLOWLIST entry ${key}: no blocking immediate root there`);

  // Third pass (C419): every ON_FRAME_TABLE row must advance its own var on every path.
  for (const f of files) {
    f.labelAt = new Map();
    for (const [label, li] of f.labels) f.labelAt.set(li, label);
  }
  const NUM = /^(0x[\da-f]+|\d+)$/i;
  // null when every path from row.script advances row.var (or warps away), else the first
  // bad path as "<what> without advancing VAR (file:line) via <label>" or an unresolved label.
  // coord (C421 re-fire pass): `applymovement` of the player also counts as advancing (the
  // player has left the trigger tile), and the message says "... or moving the player".
  const walkOnFrame = (row, mapName, coord = false) => {
    const start = resolve(row.script, mapName);
    if (!start) return `unresolved label ${row.script}`;
    const same = (n) => (NUM.test(n) && NUM.test(row.value) ? Number(n) === Number(row.value) : n === row.value);
    const seen = new Set();
    const todo = [{ fi: start.fi, li: start.li, adv: false, stack: [], label: row.script, excl: [], sw: '' }];
    while (todo.length) {
      let { fi, li, adv, stack, label, excl, sw } = todo.pop();
      for (;;) {
        const f = files[fi];
        const stop = (what, line) => (adv ? null : `${what} without advancing ${row.var}${coord ? ' or moving the player' : ''} (${f.file}:${line}) via ${label}`);
        if (li >= f.lines.length) {
          const bad = stop('end of file', f.lines.length);
          if (bad) return bad;
          break;
        }
        const key = `${fi}:${li}:${adv ? 1 : 0}:${stack.map((r) => `${r.fi}.${r.li}`).join('/')}:${excl.join('/')}:${sw}`;
        if (seen.has(key)) break;
        seen.add(key);
        if (f.labelAt.has(li)) label = f.labelAt.get(li);
        const l = f.lines[li];
        const cmd = l.cmd;
        if (!cmd) {
          li++;
          continue;
        }
        // A macro written in script commands (EventMacro_*) ends where its last command does.
        const macro = macros.get(cmd);
        const macroLast = macro && !macro.last.startsWith('.') ? macro.last : '';
        if (cmd.startsWith('warp') || LEAVE_CMDS.has(cmd) || (cmd === 'special' && WARP_SPECIALS.has(l.args[0]))) break;
        if (['end', 'releaseall_end', 'step_end'].includes(cmd) || macroLast === 'end' || cmd.startsWith('.')) {
          const bad = stop(macroLast === 'end' ? `end in macro ${cmd}` : cmd.startsWith('.') ? `fall-through into data ${cmd}` : 'end', l.line);
          if (bad) return bad;
          break;
        }
        if (cmd === 'return' || macroLast === 'return') {
          if (!stack.length) {
            const bad = stop(cmd === 'return' ? 'return' : `return in macro ${cmd}`, l.line);
            if (bad) return bad;
            break;
          }
          ({ fi, li } = stack[stack.length - 1]);
          stack = stack.slice(0, -1);
          excl = [];
          sw = '';
          continue;
        }
        if (coord && (cmd === 'applymovement' || cmd === 'applywaitmovement') && PLAYER_IDS.has(l.args[0])) adv = true;
        else if (l.args[0] === row.var) {
          if (cmd === 'setvar') adv = !same(l.args[1] || '');
          else if (['addvar', 'subvar', 'copyvar', 'specialvar'].includes(cmd)) adv = true;
        }
        // Two-valued knowledge (PAIRS): `cond` is [var, value, jumpsWhenEqual] for the branch
        // lines it understands; excl holds "var=value" facts meaning var != value on this path.
        const cond =
          cmd === 'goto_if_eq' || cmd === 'goto_if_ne' ? [l.args[0], l.args[1], cmd === 'goto_if_eq']
          : cmd === 'goto_if_set' || cmd === 'goto_if_unset' ? [l.args[0], 'set', cmd === 'goto_if_set']
          : cmd === 'case' && sw ? [sw, l.args[0], true]
          : null;
        if (cmd === 'switch') {
          excl = [];
          sw = l.args[0] || '';
          li++;
          continue;
        }
        if (!cond && cmd !== 'goto') {
          excl = [];
          sw = cmd.startsWith('goto_if') ? sw : '';
        }
        const isCond = /^(goto|call)_if/.test(cmd) || cmd === 'case';
        if (cmd === 'goto' || cmd === 'call' || isCond) {
          const t = isCond ? l.args[l.args.length - 1] || '' : l.args[0] || '';
          const r = /^[A-Za-z_]\w*$/.test(t) ? resolve(t, mapName) : null;
          if (!r) return `unresolved label ${t} (${f.file}:${l.line})`;
          const calls = cmd.startsWith('call');
          // A callee that gotos back to its caller grows the stack without end
          // (BattleTowerMultiBattleRoom AskReadyForOpponents); those lines were already walked
          // at a shallower depth, so the deeper copy is dropped.
          if (calls && stack.length >= 32) break;
          const next = { fi: r.fi, li: r.li, adv, stack: calls ? stack.concat([{ fi, li: li + 1 }]) : stack, label: t, excl: calls ? [] : excl, sw: calls ? '' : sw };
          if (!isCond) {
            ({ fi, li, stack, label, excl, sw } = next);
            continue;
          }
          if (cond) {
            const [v, x, eq] = cond;
            const has = (val) => val !== undefined && excl.includes(`${v}=${val}`);
            // isX: path knows v == x; notX: knows v != x.
            const notX = has(x);
            const isX = has(other(x));
            const jumpDead = eq ? notX : isX;
            const fallDead = eq ? isX : notX;
            const factEq = other(x) !== undefined ? [`${v}=${other(x)}`] : [];
            const factNe = [`${v}=${x}`];
            if (!jumpDead) todo.push({ ...next, excl: excl.concat(eq ? factEq : factNe) });
            if (fallDead) break;
            excl = excl.concat(eq ? factNe : factEq);
          } else todo.push(next);
        }
        li++;
      }
    }
    return null;
  };
  let frameRows = 0;
  // Every coord-trigger key (coordKey, var-0 included) and ON_FRAME key: the scene list that
  // check_playtest R7 compares with playtests/scene_releases.json (C421).
  const sceneKeys = [];
  for (const m of inputs.maps) for (const ev of m.json.coord_events || []) if (ev.type === 'trigger') sceneKeys.push(coordKey(m.name, ev));
  const usedFrame = new Set();
  for (const m of inputs.maps) {
    const own = mapFile.get(m.name);
    if (own === undefined) continue;
    for (const row of onFrameRows(files[own], (l) => resolve(l, m.name), files)) {
      frameRows++;
      const key = `${m.name} ${row.var} ${row.value} ${row.script}`;
      sceneKeys.push(key);
      const hit = walkOnFrame(row, m.name);
      if (!hit) continue;
      if (onFrameAllow[key]) {
        usedFrame.add(key);
        continue;
      }
      errors.push(`ONFRAME ${m.name} ${row.var}==${row.value} ${row.script} -> ${hit}`);
    }
  }
  for (const key of Object.keys(onFrameAllow)) if (!usedFrame.has(key)) errors.push(`stale ONFRAME_ALLOWLIST entry ${key}: no on-frame row there that ends without advancing its var`);

  // Fourth pass (C421, tech-debt 408b): a var-gated coord trigger re-fires on every step onto
  // its tile while VAR == VALUE, so every path must advance VAR, move the player, or warp.
  const warnings = [];
  const hits = []; // every re-fire hit before allowlisting, {key, label} (vanilla baseline runs)
  let coordRows = 0;
  const usedRefire = new Set();
  const usedKnown = new Set();
  for (const m of inputs.maps) {
    for (const ev of m.json.coord_events || []) {
      if (ev.type !== 'trigger' || isVar0(ev)) continue;
      coordRows++;
      const row = { var: String(ev.var), value: String(ev.var_value), script: ev.script };
      const key = coordKey(m.name, ev);
      const hit = walkOnFrame(row, m.name, true);
      if (!hit) continue;
      hits.push({ key, label: (/ via (\w+)$/.exec(hit) || [])[1] || '' });
      if (refireAllow[key]) {
        usedRefire.add(key);
        continue;
      }
      const line = `REFIRE ${m.name} ${ev.x},${ev.y} ${row.var}==${row.value} ${row.script} -> ${hit}`;
      if (refireKnown[key]) {
        usedKnown.add(key);
        const { why, target } = refireKnown[key];
        if (expired(target, cycle)) errors.push(`${line} [REFIRE_KNOWN_ISSUES target ${target} has passed (current C${cycle}): fix it or re-plan it]`);
        else warnings.push(`${line} [known issue, target ${target}: ${why}]`);
        continue;
      }
      errors.push(line);
    }
  }
  for (const key of Object.keys(refireAllow)) if (!usedRefire.has(key)) errors.push(`stale REFIRE_ALLOWLIST entry ${key}: no var-gated coord trigger there that ends without advancing its var`);
  for (const key of Object.keys(refireKnown)) if (!usedKnown.has(key)) errors.push(`stale REFIRE_KNOWN_ISSUES entry ${key}: no var-gated coord trigger there that ends without advancing its var`);
  return { errors, warnings, hits, sceneKeys, scanned, roots, allowlisted: usedImm.size, frameRows, frameAllowlisted: usedFrame.size, coordRows, refireAllowlisted: usedRefire.size, refireKnown: usedKnown.size };
}

// "<Map> <x>,<y> <VAR> <VALUE> <SCRIPT>": the REFIRE_ALLOWLIST / scene-manifest key of a coord
// trigger (var-0 triggers too, with VAR "0").
const coordKey = (mapName, ev) => `${mapName} ${ev.x},${ev.y} ${ev.var} ${ev.var_value} ${ev.script}`;

// Parsed scripts.inc -> [{var, value, script}]: every map_script_2 row of the table that its
// *_MapScripts:: points MAP_SCRIPT_ON_FRAME_TABLE at (rows until `.2byte 0`).
function onFrameRows(f, resolve, files) {
  const out = [];
  const table = [...f.labels.keys()].find((l) => l.endsWith('_MapScripts'));
  if (!table) return out;
  for (let i = f.labels.get(table); i < f.lines.length; i++) {
    const l = f.lines[i];
    if (l.cmd === '.byte' || l.cmd === 'end') break;
    if (l.cmd !== 'map_script' || l.args[0] !== 'MAP_SCRIPT_ON_FRAME_TABLE') continue;
    const at = resolve(l.args[1]);
    if (!at) continue;
    const tf = files[at.fi];
    for (let j = at.li; j < tf.lines.length; j++) {
      const r = tf.lines[j];
      if (r.cmd === '.2byte') break;
      if (r.cmd === 'map_script_2' && r.args.length >= 3) out.push({ var: r.args[0], value: r.args[1], script: r.args[2] });
    }
  }
  return out;
}

// Parsed scripts.inc -> [{type, root}] from its *_MapScripts:: table (map_script rows until
// `.byte 0`); an ON_WARP_INTO_MAP_TABLE row contributes every map_script_2 label of its table.
function immediateRoots(f) {
  const out = [];
  const table = [...f.labels.keys()].find((l) => l.endsWith('_MapScripts'));
  if (!table) return out;
  for (let i = f.labels.get(table); i < f.lines.length; i++) {
    const l = f.lines[i];
    if (l.cmd === '.byte' || l.cmd === 'end') break;
    if (l.cmd !== 'map_script' || l.args.length < 2) continue;
    const type = l.args[0].replace(/^MAP_SCRIPT_/, '');
    if (IMMEDIATE_TYPES.has(type)) out.push({ type, root: l.args[1] });
    else if (type === WARP_INTO_TABLE && f.labels.has(l.args[1])) {
      for (let j = f.labels.get(l.args[1]); j < f.lines.length; j++) {
        const r = f.lines[j];
        if (r.cmd === '.2byte') break;
        if (r.cmd === 'map_script_2' && r.args.length >= 3) out.push({ type: 'ON_WARP_INTO', root: r.args[2] });
      }
    }
  }
  return out;
}

function readInputs() {
  const maps = [];
  for (const name of fs.readdirSync(MAPS_DIR).sort()) {
    const jp = path.join(MAPS_DIR, name, 'map.json');
    if (!fs.existsSync(jp)) continue;
    const sp = path.join(MAPS_DIR, name, 'scripts.inc');
    maps.push({ name, json: JSON.parse(fs.readFileSync(jp, 'utf8')), scripts: fs.existsSync(sp) ? fs.readFileSync(sp, 'utf8') : undefined });
  }
  const common = COMMON.map((f) => ({ file: path.relative(ROOT, f), text: fs.readFileSync(f, 'utf8') }));
  return { maps, common, macros: fs.readFileSync(MACROS, 'utf8') };
}

function selftest() {
  const trig = (x, script, v = '0') => ({ type: 'trigger', x, y: 1, elevation: 3, var: v, var_value: '0', script });
  const scripts = [
    'T_EventScript_Lock::',
    '\tlock',
    '\trelease',
    '\tend',
    '',
    'T_EventScript_ViaGoto::',
    '\tgoto_if_set FLAG_X, T_EventScript_Quiet',
    '\tgoto T_EventScript_Talk',
    '',
    'T_EventScript_Quiet::',
    '\tsetvar VAR_TEMP_1, 1',
    '\tsetflag FLAG_X',
    '\tend',
    '',
    'T_EventScript_Talk::',
    '\tmsgbox T_Text_Hi, MSGBOX_DEFAULT',
    '\tend',
    '',
    'T_EventScript_FallThrough::',
    '\tsetvar VAR_TEMP_1, 1',
    'T_EventScript_FallThrough_Next::',
    '\twaitmovement 0',
    '\tend',
  ].join('\n');
  const map = (coord) => ({ maps: [{ name: 'T', json: { coord_events: coord }, scripts }], common: [] });
  // Map I: one map_script row of `type` pointing at `root`, plus every label the cases use.
  const immScripts = (type, root) => [
    'I_MapScripts::',
    `\tmap_script MAP_SCRIPT_${type}, ${root}`,
    '\t.byte 0',
    '',
    'I_OnTransition:',
    '\tsetvar VAR_TEMP_1, 0',
    '\tcall I_EventScript_Talk',
    '\tend',
    '',
    'I_EventScript_Talk::',
    '\tmsgbox I_Text_Hi, MSGBOX_DEFAULT',
    '\treturn',
    '',
    'I_OnQuiet:',
    '\tsetmetatile 1, 1, METATILE_X, TRUE',
    '\tend',
    '',
    'I_OnFrame:',
    '\tmap_script_2 VAR_TEMP_1, 0, I_EventScript_FrameTalk',
    '\t.2byte 0',
    '',
    'I_EventScript_FrameTalk::',
    '\tsetvar VAR_TEMP_1, 1',
    '\tmsgbox I_Text_Hi, MSGBOX_DEFAULT',
    '\tend',
    '',
    'I_OnWarp:',
    '\tmap_script_2 VAR_TEMP_1, 0, I_EventScript_WarpDelay',
    '\t.2byte 0',
    '',
    'I_EventScript_WarpDelay::',
    '\tdelay 1',
    '\tend',
    '',
    'I_OnResumeMacro:',
    '\tcall I_EventScript_TryRemove',
    '\tend',
    '',
    'I_EventScript_TryRemove::',
    '\tM_Remove',
    '',
    'I_EventScript_Later::',
    '\tlock',
    '\tend',
    '',
    'I_OnResumeTalk:',
    '\tM_Talk',
    '\tend',
  ].join('\n');
  const macros = ['\t.macro M_Remove', '\tremoveobject VAR_LAST_TALKED', '\treturn', '\t.endm', '\t.macro M_Talk', '\tlock', '\trelease', '\t.endm'].join('\n');
  const imm = (type, root = 'I_OnTransition') => ({ maps: [{ name: 'I', json: {}, scripts: immScripts(type, root) }], common: [], macros });
  // Map F (C419): one ON_FRAME row `VAR_F == 1 -> root`; every case's script is in the file.
  const frameScripts = (root) => [
    'F_MapScripts::',
    '\tmap_script MAP_SCRIPT_ON_FRAME_TABLE, F_OnFrame',
    '\t.byte 0',
    '',
    'F_OnFrame:',
    `\tmap_script_2 VAR_F, 1, ${root}`,
    '\t.2byte 0',
    '',
    'F_EventScript_FlagOnly::',
    '\tsetflag FLAG_X',
    '\tend',
    '',
    'F_EventScript_EarlyOut::',
    '\tgoto_if_set FLAG_X, F_EventScript_EarlyOutEnd',
    '\tlockall',
    '\tmsgbox F_Text_Call, MSGBOX_DEFAULT',
    '\tsetflag FLAG_X',
    '\tsetvar VAR_F, 2',
    '\treleaseall',
    'F_EventScript_EarlyOutEnd::',
    '\tend',
    '',
    'F_EventScript_BothPaths::',
    '\tgoto_if_set FLAG_X, F_EventScript_BothPathsEnd',
    '\tsetflag FLAG_X',
    '\tsetvar VAR_F, 2',
    '\tend',
    'F_EventScript_BothPathsEnd::',
    '\tsetvar VAR_F, 2',
    '\tend',
    '',
    'F_EventScript_ViaCall::',
    '\tcall F_EventScript_Advance',
    '\tend',
    '',
    'F_EventScript_Advance::',
    '\tsetvar VAR_F, 2',
    '\treturn',
    '',
    'F_EventScript_SetBack::',
    '\tsetvar VAR_F, 2',
    '\tsetvar VAR_F, 1',
    '\tend',
    '',
    'F_EventScript_YesNo::',
    '\tmsgbox F_Text_Call, MSGBOX_YESNO',
    '\tgoto_if_eq VAR_RESULT, YES, F_EventScript_BothPathsEnd',
    '\tgoto_if_eq VAR_RESULT, NO, F_EventScript_BothPathsEnd',
    '\tend',
    '',
    'F_EventScript_YesOnly::',
    '\tmsgbox F_Text_Call, MSGBOX_YESNO',
    '\tgoto_if_eq VAR_RESULT, YES, F_EventScript_BothPathsEnd',
    '\tend',
    '',
    'F_EventScript_Warp::',
    '\twarp MAP_X, 1, 1',
    '\twaitstate',
    '\tend',
  ].join('\n');
  const frame = (root) => ({ maps: [{ name: 'F', json: {}, scripts: frameScripts(root) }], common: [], macros: '' });
  // Map R (C421): one var-gated coord trigger at 1,1, `VAR_R == 1 -> root`.
  const refireScripts = [
    'R_EventScript_FlagOnly::',
    '\tsetflag FLAG_X',
    '\tend',
    '',
    'R_EventScript_EarlyOut::',
    '\tlock',
    '\tgoto_if_set FLAG_X, R_EventScript_EarlyOutGo',
    '\trelease',
    '\tend',
    '',
    'R_EventScript_EarlyOutGo::',
    '\tmsgbox R_Text_Hi, MSGBOX_DEFAULT',
    '\tsetvar VAR_R, 2',
    '\trelease',
    '\tend',
    '',
    'R_EventScript_BothPaths::',
    '\tgoto_if_set FLAG_X, R_EventScript_BothPathsEnd',
    '\tsetflag FLAG_X',
    '\tsetvar VAR_R, 2',
    '\tend',
    'R_EventScript_BothPathsEnd::',
    '\tsetvar VAR_R, 2',
    '\tend',
    '',
    'R_EventScript_ViaCall::',
    '\tcall R_EventScript_Advance',
    '\tend',
    '',
    'R_EventScript_Advance::',
    '\tsetvar VAR_R, 2',
    '\treturn',
    '',
    'R_EventScript_PushBack::',
    '\tgoto_if_set FLAG_X, R_EventScript_BothPathsEnd',
    '\tlockall',
    '\tmsgbox R_Text_Hi, MSGBOX_DEFAULT',
    '\tapplymovement OBJ_EVENT_ID_PLAYER, R_Movement_Back',
    '\twaitmovement 0',
    '\treleaseall',
    '\tend',
    '',
    'R_EventScript_MoveThenSetBack::',
    '\tapplymovement LOCALID_PLAYER, R_Movement_Back',
    '\twaitmovement 0',
    '\tsetvar VAR_R, 1',
    '\tend',
    '',
    'R_EventScript_Warp::',
    '\tgoto_if_set FLAG_X, R_EventScript_BothPathsEnd',
    '\twarp MAP_X, 1, 1',
    '\twaitstate',
    '\tend',
    '',
    'R_Movement_Back:',
    '\twalk_down',
    '\tstep_end',
  ].join('\n');
  const refire = (root, v = 'VAR_R') => ({ maps: [{ name: 'R', json: { coord_events: [{ type: 'trigger', x: 1, y: 1, elevation: 3, var: v, var_value: '1', script: root }] }, scripts: refireScripts }], common: [], macros: '' });
  const RKEY = (root) => `R 1,1 VAR_R 1 ${root}`;
  const cases = [
    { name: 'var-0 trigger that locks', inputs: map([trig(1, 'T_EventScript_Lock')]), pass: false, mention: 'T 1,1 T_EventScript_Lock -> lock (data/maps/T/scripts.inc:2)' },
    { name: 'var-0 trigger reaching msgbox through goto', inputs: map([trig(2, 'T_EventScript_ViaGoto')]), pass: false, mention: '-> msgbox' },
    { name: 'var-0 trigger falling through into a label that waits', inputs: map([trig(3, 'T_EventScript_FallThrough')]), pass: false, mention: '-> waitmovement' },
    { name: 'var-0 trigger with an unknown label', inputs: map([trig(4, 'T_EventScript_Missing')]), pass: false, mention: 'unresolved label T_EventScript_Missing' },
    { name: 'var-0 trigger that only sets a var and a flag', inputs: map([trig(5, 'T_EventScript_Quiet')]), pass: true },
    // (its re-fire, C421's pass, is allowlisted here: this case is about the var-0 pass)
    { name: 'var-gated trigger that locks', inputs: map([trig(6, 'T_EventScript_Lock', 'VAR_TEMP_1')]), refireAllow: { 'T 6,1 VAR_TEMP_1 0 T_EventScript_Lock': 'selftest' }, pass: true },
    { name: 'allowlisted var-0 lock', inputs: map([trig(1, 'T_EventScript_Lock')]), allow: { 'T 1,1': 'selftest' }, pass: true },
    { name: 'stale allowlist entry', inputs: map([trig(5, 'T_EventScript_Quiet')]), allow: { 'T 5,1': 'selftest' }, pass: false, mention: 'stale ALLOWLIST entry T 5,1' },
    // Second pass (C411): map-header scripts run by RunScriptImmediately.
    { name: 'ON_TRANSITION calling a label that does msgbox', inputs: imm('ON_TRANSITION'), pass: false, mention: 'IMMEDIATE I ON_TRANSITION I_OnTransition -> msgbox (data/maps/I/scripts.inc:' },
    { name: 'ON_LOAD that only sets metatiles', inputs: imm('ON_LOAD', 'I_OnQuiet'), pass: true },
    { name: 'ON_FRAME_TABLE row that waits (global context, skipped)', inputs: imm('ON_FRAME_TABLE', 'I_OnFrame'), pass: true },
    { name: 'ON_WARP_INTO_MAP_TABLE row that delays', inputs: imm('ON_WARP_INTO_MAP_TABLE', 'I_OnWarp'), pass: false, mention: 'IMMEDIATE I ON_WARP_INTO I_EventScript_WarpDelay -> delay' },
    { name: 'macro ending in return stops the fall-through', inputs: imm('ON_RESUME', 'I_OnResumeMacro'), pass: true },
    { name: 'macro whose body waits', inputs: imm('ON_RESUME', 'I_OnResumeTalk'), pass: false, mention: 'lock in macro M_Talk' },
    { name: 'allowlisted immediate root', inputs: imm('ON_TRANSITION'), immAllow: { 'I ON_TRANSITION I_OnTransition': 'selftest' }, pass: true },
    { name: 'stale immediate allowlist entry', inputs: imm('ON_LOAD', 'I_OnQuiet'), immAllow: { 'I ON_LOAD I_OnQuiet': 'selftest' }, pass: false, mention: 'stale IMMEDIATE_ALLOWLIST entry I ON_LOAD I_OnQuiet' },
    // Third pass (C419): ON_FRAME rows must advance their own var on every path.
    { name: 'ON_FRAME row that only sets a flag', inputs: frame('F_EventScript_FlagOnly'), pass: false, mention: 'ONFRAME F VAR_F==1 F_EventScript_FlagOnly -> end without advancing VAR_F (data/maps/F/scripts.inc:11) via F_EventScript_FlagOnly' },
    { name: 'ON_FRAME goto_if_set early-out to a bare end (#226)', inputs: frame('F_EventScript_EarlyOut'), pass: false, mention: '-> end without advancing VAR_F (data/maps/F/scripts.inc:21) via F_EventScript_EarlyOutEnd' },
    { name: 'ON_FRAME setvar on both paths', inputs: frame('F_EventScript_BothPaths'), pass: true },
    { name: 'ON_FRAME setvar inside a called subroutine', inputs: frame('F_EventScript_ViaCall'), pass: true },
    { name: 'ON_FRAME setvar back to the row value', inputs: frame('F_EventScript_SetBack'), pass: false, mention: 'ONFRAME F VAR_F==1 F_EventScript_SetBack -> end without advancing VAR_F' },
    { name: 'ON_FRAME YES/NO ladder: the end after it is unreachable', inputs: frame('F_EventScript_YesNo'), pass: true },
    { name: 'ON_FRAME YES-only branch: the NO path ends', inputs: frame('F_EventScript_YesOnly'), pass: false, mention: 'ONFRAME F VAR_F==1 F_EventScript_YesOnly -> end without advancing VAR_F' },
    { name: 'ON_FRAME warp leaves the map', inputs: frame('F_EventScript_Warp'), pass: true },
    { name: 'allowlisted ON_FRAME row', inputs: frame('F_EventScript_FlagOnly'), frameAllow: { 'F VAR_F 1 F_EventScript_FlagOnly': 'selftest' }, pass: true },
    { name: 'stale ON_FRAME allowlist entry', inputs: frame('F_EventScript_BothPaths'), frameAllow: { 'F VAR_F 1 F_EventScript_BothPaths': 'selftest' }, pass: false, mention: 'stale ONFRAME_ALLOWLIST entry F VAR_F 1 F_EventScript_BothPaths' },
    // Fourth pass (C421): var-gated coord triggers must advance their var, move the player, or warp.
    { name: 'REFIRE flag-only script', inputs: refire('R_EventScript_FlagOnly'), pass: false, mention: 'REFIRE R 1,1 VAR_R==1 R_EventScript_FlagOnly -> end without advancing VAR_R or moving the player (data/maps/R/scripts.inc:3) via R_EventScript_FlagOnly' },
    { name: 'REFIRE goto_if_set early-out to lock; release; end (Route126 shape)', inputs: refire('R_EventScript_EarlyOut'), pass: false, mention: '-> end without advancing VAR_R or moving the player (data/maps/R/scripts.inc:9) via R_EventScript_EarlyOut' },
    { name: 'REFIRE setvar on both branches', inputs: refire('R_EventScript_BothPaths'), pass: true },
    { name: 'REFIRE setvar inside a called subroutine', inputs: refire('R_EventScript_ViaCall'), pass: true },
    { name: 'REFIRE applymovement OBJ_EVENT_ID_PLAYER on the no-advance branch', inputs: refire('R_EventScript_PushBack'), pass: true },
    { name: 'REFIRE setvar back to VALUE after moving the player', inputs: refire('R_EventScript_MoveThenSetBack'), pass: false, mention: 'REFIRE R 1,1 VAR_R==1 R_EventScript_MoveThenSetBack -> end without advancing VAR_R or moving the player' },
    { name: 'REFIRE warp on the bare branch', inputs: refire('R_EventScript_Warp'), pass: true },
    { name: 'stale REFIRE_ALLOWLIST entry', inputs: refire('R_EventScript_BothPaths'), refireAllow: { [RKEY('R_EventScript_BothPaths')]: 'selftest' }, pass: false, mention: `stale REFIRE_ALLOWLIST entry ${RKEY('R_EventScript_BothPaths')}` },
    { name: 'REFIRE allowlisted hit', inputs: refire('R_EventScript_FlagOnly'), refireAllow: { [RKEY('R_EventScript_FlagOnly')]: 'selftest' }, pass: true },
    { name: 'REFIRE known issue before its target cycle (warning only)', inputs: refire('R_EventScript_FlagOnly'), refireKnown: { [RKEY('R_EventScript_FlagOnly')]: { why: 'selftest', target: 'C422' } }, cycle: 421, pass: true },
    { name: 'REFIRE known issue at its target cycle', inputs: refire('R_EventScript_FlagOnly'), refireKnown: { [RKEY('R_EventScript_FlagOnly')]: { why: 'selftest', target: 'C422' } }, cycle: 422, pass: false, mention: 'REFIRE_KNOWN_ISSUES target C422 has passed (current C422)' },
    { name: 'stale REFIRE_KNOWN_ISSUES entry', inputs: refire('R_EventScript_BothPaths'), refireKnown: { [RKEY('R_EventScript_BothPaths')]: { why: 'selftest', target: 'C422' } }, pass: false, mention: `stale REFIRE_KNOWN_ISSUES entry ${RKEY('R_EventScript_BothPaths')}` },
    { name: 'TRIGGER_RUN_IMMEDIATELY is var 0 (var-0 pass, not re-fire)', inputs: map([trig(1, 'T_EventScript_Lock', 'TRIGGER_RUN_IMMEDIATELY')]), pass: false, mention: 'T 1,1 T_EventScript_Lock -> lock' },
  ];
  let bad = 0;
  for (const c of cases) {
    const { errors } = check(c.inputs, c.allow || {}, c.immAllow || {}, c.frameAllow || {}, c.refireAllow || {}, c.refireKnown || {}, c.cycle ?? null);
    const ok = c.pass ? errors.length === 0 : errors.length === 1 && errors[0].includes(c.mention);
    if (!ok) {
      bad++;
      console.error(`check_coord_triggers selftest FAILED: ${c.name} (expected ${c.pass ? 'pass' : `fail naming "${c.mention}"`}); errors: ${JSON.stringify(errors)}`);
    }
  }
  if (bad) process.exit(1);
  console.log(`check_coord_triggers selftest OK (${cases.length} cases)`);
}

function main() {
  if (process.argv.includes('--selftest')) {
    selftest();
    return;
  }
  const cycle = currentCycle();
  if (cycle === null) console.warn('check_coord_triggers: warning: ../journal unreadable, REFIRE_KNOWN_ISSUES targets not checked');
  const r = check(readInputs(), ALLOWLIST, IMMEDIATE_ALLOWLIST, ONFRAME_ALLOWLIST, REFIRE_ALLOWLIST, REFIRE_KNOWN_ISSUES, cycle);
  const { errors, warnings, scanned, roots, allowlisted, frameRows, frameAllowlisted, coordRows } = r;
  // --hits: every re-fire hit as JSON, before allowlisting (the vanilla baseline comparison, C421).
  if (process.argv.includes('--hits')) {
    console.log(JSON.stringify(r.hits, null, 1));
    return;
  }
  if (roots < MIN_IMMEDIATE_ROOTS) errors.push(`only ${roots} immediate map-script roots found (< ${MIN_IMMEDIATE_ROOTS}): the *_MapScripts:: parser is broken`);
  if (frameRows < MIN_ONFRAME_ROWS) errors.push(`only ${frameRows} on-frame rows found (< ${MIN_ONFRAME_ROWS}): the ON_FRAME_TABLE parser is broken`);
  if (coordRows < MIN_COORD_ROWS) errors.push(`only ${coordRows} var-gated coord triggers found (< ${MIN_COORD_ROWS}): the map.json coord_events scan is broken`);
  for (const w of warnings) console.warn(`check_coord_triggers: warning: ${w}`);
  if (errors.length) {
    console.error(`check_coord_triggers: ${errors.length} error(s): var-0 triggers or immediate map scripts (ON_LOAD/ON_TRANSITION/ON_RESUME/ON_RETURN_TO_FIELD/ON_DIVE_WARP/ON_WARP_INTO) reach a blocking command; RunScriptImmediately passes no frame. Var-gate a trigger with a VAR_TEMP; move map-script waits to an ON_FRAME_TABLE row. ONFRAME rows (TryRunOnFrameMapScript) restart every frame until their var changes: setvar it on every path, early-outs included. REFIRE coord triggers re-run on every step onto the tile until their var changes: setvar it (VAR_TEMP_*) on the no-op path, or move the player:`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  console.log(`check_coord_triggers: OK (${scanned} var-0 triggers scanned, ${roots} immediate map-script roots scanned (${allowlisted} allowlisted), ${frameRows} on-frame rows scanned (${frameAllowlisted} allowlisted), ${coordRows} var-gated coord triggers scanned (${r.refireAllowlisted} allowlisted, ${r.refireKnown} known issues), 0 blocking)`);
}

if (require.main === module) main();

// All coord-trigger + ON_FRAME scene keys of a tree (default: this one), for check_playtest R7.
function sceneKeys(inputs = readInputs()) {
  return check(inputs, {}, {}, {}, {}, {}).sceneKeys;
}

module.exports = { check, parseScript, isBlocking, sceneKeys, readInputs, coordKey };
