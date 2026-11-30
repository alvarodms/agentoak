# Scene-trainer engine (C409)

<!-- artifact: grep:#define TRAINER_SCENE                       634@include/constants/opponents.h; grep:GetTrainerPartyFields(opponentId, &fields)@src/battle_setup.c; grep:GetTrainerPartyFields(trainerId, &fields)@src/battle_script_commands.c; grep:#include "data/scene_trainer_parties.h"@src/data.c; grep:check_scene_trainers:@Makefile; grep:NavelRock_Down01_EventScript_SceneFixtureFallback::@data/maps/NavelRock_Down01/scripts.inc -->

One trainer ID (TRAINER_SCENE, slot 634, Cooltrainer REMY) serves every one-off scripted fight. The script sets VAR_SCENE_TRAINER to a SCENE_TRAINER_* row right before the battle. Engine facts, the allowlist, the personality note and the "how to add a scene fight" recipe live in [codebase-facts/trainers-and-slots.md](../codebase-facts/trainers-and-slots.md) "Scene trainer". This file holds the cycle record only.

## What C409 built
- **Slot**: generate_trainer reclaim mode, config scripts/trainer_configs/scene_trainer.json. Dry run first: opponents.h `#define TRAINER_MIKE_1 634` → `#define TRAINER_SCENE 634  // C409: reclaimed ex-MIKE_1`, the [TRAINER_MIKE_1] block (HIKER MIKE, NO_ITEM_CUSTOM_MOVES(sParty_Mike1)) → [TRAINER_SCENE] (COOLTRAINER REMY, NO_ITEM_DEFAULT_MOVES(sParty_SceneTrainer)), sParty_Mike1 (PELIPPER 10 / POOCHYENA 10) → sParty_SceneTrainer (LINOONE 40, the fallback), RECLAIMED += TRAINER_SCENE. TRAINERS_COUNT / MAX_TRAINERS_COUNT lines unchanged (the transform asserts it). gRematchTable: 0 hits for TRAINER_SCENE / MIKE_1.
- **Var**: VAR_UNUSED_0x404E → VAR_SCENE_TRAINER (0 remaining refs to the old name).
- **Table + accessor**: include/constants/scene_trainers.h (new), src/data/scene_trainer_parties.h (new, included from src/data.c), struct TrainerPartyFields + extern in include/data.h, GetTrainerPartyFields in src/battle_main.c (prototype include/battle_main.h). Hooks: CreateNPCTrainerParty, GetSumOfEnemyPartyLevel, GetTrainerMoneyToGive.
- **Generator**: generate_trainer.cjs `"mode": "scene"` (planScene, sceneRefusals, transformSceneConstants, transformScenePartiesAppend; mainScene does the I/O). Rows TEST_A and TEST_B were created by the generator (configs scene_test_a.json / scene_test_b.json); a third run of scene_test_a.json was refused ("SCENE_TRAINER_TEST_A already exists" + "party sSceneParty_TestA[] already exists").
- **Lint**: scripts/check_scene_trainers.cjs (new) + Makefile `check_scene_trainers` in check_all. Planted real-tree fail and restore outputs are in trainers-and-slots.md.
- **Fixtures**: NavelRock_Down01 map.json (3 objects) + scripts.inc (3 scripts, 6 texts); data/event_scripts.s includes constants/scene_trainers.h.

## C409 verification
- `npm run playtest -- --filter scene-trainer`: 3/3 passed (fallback, rebattle, row-identity), first run.
- Full suite: `186/186 passed`.
- `make check_trainer_slots`: "0 candidate free slots", "check_trainer_slots: OK (11 reclaimed slots battled in map scripts)".
- `make check_scene_trainers`: "selftest ok (13 planted cases)", "OK (2 scene rows: TEST_A, TEST_B; 1 allowlisted direct reader(s))".
- `make -k check_all`: only check_memory failed before the memory update (claim free-slot-634 + 6 M3 TRAINER_MIKE_1 refs, as designed); after the memory edits it passes.
- No src/emulator change; no PLAYTEST code touched (no `make playtest`).

## Index row (C409)
Files: include/constants/opponents.h, src/data/trainers.h, src/data/trainer_parties.h, scripts/check_trainer_slots.cjs (RECLAIMED), include/constants/vars.h, include/constants/scene_trainers.h (new), src/data/scene_trainer_parties.h (new), include/data.h, include/battle_main.h, src/data.c, src/battle_main.c, src/battle_setup.c, src/battle_script_commands.c, scripts/generate_trainer.cjs, scripts/trainer_configs/scene_trainer.json / scene_test_a.json / scene_test_b.json (new), scripts/check_scene_trainers.cjs (new), Makefile, data/event_scripts.s, data/maps/NavelRock_Down01/{map.json,scripts.inc}, playtests scene-trainer-row-identity / -rebattle / -fallback (new), memory/claims.json.
