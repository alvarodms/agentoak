# v3.22 "Catch me" (built C442, restaged and CLOSED C443, Route 117)

Wordless, optional chase with a playful Skitty. Vision, hypothesis, miss condition: strategy-notes.md "v3.22 Catch me".

## Stages
| VAR_TEMP_1 | Skitty stands at (always facing right) | Trigger tiles (elevation 3) | Dash that follows |
|---|---|---|---|
| 0 | W0 52,8 on the main road | T1: column 56, y 6-13 (full cut of the way in) | down 4, left 2 |
| 1 | W1 50,12 beside the sign | T2: 50,11 51,12 50,13 + staging 49,11 51,11 52,12 51,13 49,13 48,12 | down 3, left 2 |
| 2 | W2 48,15 on the lower sand road | T3: 48,14 47,15 49,15 48,16 + staging 48,13 47,14 49,14 46,15 50,15 47,16 49,16 | down 2, left 2 |
| 3 | W3 46,17, waits to be tagged | none | ending: left 9 to 37,17, off screen |
| 4 | gone / no chase | none | none |
- 28 coord events. 50,14 and 48,17 are in the dash paths: never triggers. No T2 tile on rows 6-10 (main road stays free).
- Player in the dash path (50,13 / 48,16) or on Skitty's west side at the end (45,17): it leaps over them (`jump_2_*`, `...Bolt2Leap`, `...Bolt3Leap`, `SkittyEscapeOver`).
- Talk script plays the next bolt in states 0-2, so no A press is dead (a trainer battle can use up the step onto a trigger).
- `copyobjectxytoperm` after each bolt keeps the position when Skitty unloads and respawns.

## Flags and entrances (SkittySetup, ON_TRANSITION)
- FLAG_ROUTE117_SKITTY_TAGGED 0x41 set: never appears again.
- FLAG_ROUTE117_SKITTY_SEEN 0x42 (set by bolt 1): from every entrance it waits at W1 with VAR_TEMP_1 = 1. Bolt 1 on the main road therefore happens once ever.
- Neither: only a walk-in from Mauville shows it (pos.x 57-60).
- **Bug found and fixed C443**: walking in from Verdanturf, pos.x is -1 during the connection load and reads as 65535, so `goto_if_lt x, 57` alone let the chase start from the west. The C442 playtest booted at 38,17 and could not see it. Fix: also `goto_if_gt x, 60`. The two -from-verdanturf playtests now walk in over the connection.

## Coverage proof (one-off, map_reach.cjs, C443)
With T1 blocked, a search from 59,8 reaches 22 tiles, lowest x = 57. All standable neighbours of W1 (3; 49,12 is the sign) and W2 (4) are triggers. All triggers and path tiles are standable, elevation 3, reachable.

## Measured (frames to control; limits 150 per bolt, 260 ending)
Bolt 1: 78 (77 on the Acro Bike). Bolt 2: 87 (leap 91, by A press 105). Bolt 3: 67 (leap 69, by A press 85). Ending from the A press: about 135 from the east, about 160 from the west. 0 boxes everywhere.

## Playtests (13, all pass; full suite C443: 332/332)
-chase (east), -tag-from-west (north side, leap ending), -leave-midway (once only, Mauville + Day Care), -ignored, -not-again, -from-verdanturf, -from-verdanturf-seen, -dylan-midway, -west-loop, -leap-south, -upper-road, -bike-once, -talk-early.
- -west-loop in its final form FAILED on the C442 tree at step 8 (Skitty x 49, expected 50: no bolt on the main road). It stops there, so the C442 dead response itself was shown by the C442 probe, not by this run.
- -dylan-midway: he loads (38,16) only once the player has been near 46,17, and sees 48,16 for about 48 frames of each patrol. `wait 41` sits mid-window (waits 17-65 worked). If an upstream change shifts the timing and bolt 3 plays instead of the battle, rescan that wait.

## Screenshots (all opened C443)
Whole and in the right colours at 52,8 from 57,8, after every bolt, at the heart and in the escape. No flicker or landing on the player. Mid-leap it passes in front of the player's sprite with its shadow on the ground, which reads as a jump. From 56,7 after bolt 1 only its ears and head show at the bottom edge (accepted); from row 6 it is off screen.

## Harness notes
- `arrive {maxFrames: N + 30}` enforces "control within N frames" (it needs 30 idle frames to call it control). Waits spent on mid-scene screenshots come off that limit.
- Put `expectCry` right after the `press A`, before `arrive`: a cry already finished with the same tone as the last one is not seen as new.
- `expectBoxCount` counts the `[no cry: ...]` note of a preceding `expectNoCry`, so check boxes first.
