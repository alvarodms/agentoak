#ifndef GUARD_CONSTANTS_SCENE_TRAINERS_H
#define GUARD_CONSTANTS_SCENE_TRAINERS_H

// C409: rows of gSceneTrainerParties (src/data/scene_trainer_parties.h), picked by
// VAR_SCENE_TRAINER when a script battles TRAINER_SCENE. Add rows with
// generate_trainer.cjs "mode": "scene", never by hand.
// SCENE_TRAINER_TEST_A / SCENE_TRAINER_TEST_B are playtest fixtures, battled only on
// NavelRock_Down01 (unreachable: no Mystic Ticket in this ROM).
// A value >= SCENE_TRAINER_COUNT falls back to TRAINER_SCENE's own trainers.h party.

#define SCENE_TRAINER_TEST_A 0
#define SCENE_TRAINER_TEST_B 1
#define SCENE_TRAINER_DAX 2
#define SCENE_TRAINER_COUNT 3

#endif // GUARD_CONSTANTS_SCENE_TRAINERS_H
