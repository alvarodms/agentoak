# v3.25 "Everybody out" (built C446, Magma Hideout, Hour ~11)

After Maxie's defeat the Magma Hideout shakes, and its grunts run past the player for the exit. The last one is the "always late to roll call" grunt, late again. Vision, hypothesis, miss: strategy-notes.md "v3.25 Everybody out".

## State: VAR_MAGMA_HIDEOUT_EVACUATION (0x40F7, ex-VAR_UNUSED_0x40F7) <!-- artifact: grep:VAR_MAGMA_HIDEOUT_EVACUATION@include/constants/vars.h -->
| Value | Meaning | Set by |
|---|---|---|
| 0 | nothing (default, and again after the beat) | first command of the 1F scene; 1F OnTransition when the player comes in by the front door (x 10, y >= 33) |
| 1 | 3F_3R armed | Maxie's script on 4F, before the fade in |
| 2 | 2F_3R armed | first command of the 3F scene; 2F_3R OnTransition if it finds 1 |
| 3 | 1F armed | first command of the 2F scene; 1F OnTransition if it finds 1 or 2 from any inside entrance |

The objects hide on FLAG_TEMP_1, except RUNNER_2 on 3F_3R, which has FLAG_TEMP_2 (check_dens: two objects on one map may not share a temp flag). No script, no trainer type. The scenes on 3F and 1F bring them in with `addobject`, which ignores the hide flag.

## Scenes and tiles
| Map | Trigger tiles (full cut) | Runner path | Why there |
|---|---|---|---|
| 4F | none (end of Maxie's script) | none | shake 1, after the fade |
| 3F_3R (shake 2) | 16,18 and 15,18 (3 and 4 steps in) | both runners enter on the stairs mat 16,21. Player on 16,18: column 15, back onto 16 at 16,16. Player on 15,18: straight up column 16. Both end on 16,11, off screen | row 18 is two tiles wide, so there is always one free lane and the "run past" staging works; the fallback was not needed |
| 2F_3R (no shake) | 16,12 15,13 17,13 (the three tiles next to the stairs) | starts 16,9, runs to 16,7, turns, "!", runs to 16,3 | the way out is one ladder column (16), so he can't be anywhere else |
| 1F (shake 3) | 10,29 and 11,29, elevation 3 (5 and 6 tiles from the exit) | enters at 10,23, one row above the screen. Player on 10,29: stops 10,28, leaves by column 11. Player on 11,29: stops 11,28, leaves by column 10. Ends on the exit 10,34 | the corridor (columns 10-11) is the only link to the entrance room; 9,29 can't be reached before one of the two |

- **Camera on 2F_3R (added to the plan)**: from 16,12 the top visible row is 8, so an "!" over 16,7 would be off screen. A camera object goes up to y 10 with him (2 tiles, or 3 from row 13) and comes back after he has left.
- **Coverage**: one-off BFS with ledges (the shortcut stairs 20,22 lead over the 20-22,24 ledges). With 10,29 and 11,29 blocked, no path reaches 10,34 from 20,23 or 25,33.
- **The stairs 31,3 never reach the exit**: that part of 1F (Grunt1 and the RARE CANDY) is a closed pocket, so the plan's third approach doesn't exist on foot. The direct route in is 1F 25,34 → 2F_1R 17,33 → 3F_1R 7,21 → 4F; Grunt1 ("always late to roll call") needs the detour 2F_1R 11,23 → 2F_2R 36,4.
- **Setup on the direct route (C447)**: Grunt3, 2F_1R 21,11 facing up, sight 3, now takes the player for the man who is always late ("Late for roll call again!"). Only his intro changed. <!-- artifact: grep:Late for roll call again!@data/maps/MagmaHideout_2F_1R/scripts.inc; playtests/magma-hideout-late-for-roll-call.json --> Proof (BFS 8,3 → 17,33): he sees 21,8 to 21,10, and with his own tile that fills the corridor (rows 8-11 at x 21); blocked, there is no path, even ignoring elevation, and the map has no ledges. Grunt14 (8,8, sees 9-15,8) was the first candidate but can be passed along row 9 in the same 79 steps. The Magma Hideout is finished after this line.
- **Boulders**: the way out goes through 5,22 / 7,22 (STRENGTH). From inside, only the 7,22 boulder can reach the runner's side, and no further than 10,22, so it can't stand in his path.

## Frames measured (trigger to control)
4F: shake starts 75 after the last A press (fade included), control 39 later. 3F: 107 west lane, 99 east lane (limit 150). 2F: 91 from 16,12, 107 from the side tiles (limit 170). 1F: about 95 to the box, 32-36 after it closes (limit 260).

## Playtests (7, the first in this hideout)
- Full suite C446: 349/349.
- `magma-evacuation-walk-out`: the Maxie battle and the whole walk to Jagged Pass, boulders included.
- `-other-lane` (15,18 / 15,13 with var 1 / 11,29), `-once` (4F and back, 17,13, 2F again), `-escape-rope`, `-long-way` (stairs 25,34, plays once), `magma-hideout-before-maxie` (var 0).
- `magma-hideout-late-for-roll-call` (C447): real stairs from 1F, spotted on 21,8, three boxes, battle, then on to 3F_1R. The other three grunts on the floor are pre-beaten.
- `useKeyItem` with ITEM_ESCAPE_ROPE works: `"read": false`, `wait 120`, `press A`, `wait 600`. It needs a real walk in through the door first (that sets the escape warp).
- A scenario that ends on Jagged Pass needs VAR_JAGGED_PASS_STATE 2, or the map draws rock over the door and the player is stuck in it.

## Files
data/maps/MagmaHideout_2F_1R/scripts.inc (C447, Grunt3 intro), data/maps/MagmaHideout_4F/scripts.inc, MagmaHideout_3F_3R + _2F_3R + _1F (scripts.inc + map.json), include/constants/vars.h, scripts/beats.json, scripts/lib/beats.cjs (MIN_ROWS 32), scripts/data/scene_releases.json (7 rows), 6 playtests, memory/claims.json.

# Same cycle: check_switchin_abilities <!-- artifact: scripts/check_switchin_abilities.cjs; grep:check_switchin_abilities:@Makefile -->
Lint for the C436/C437 freeze, in check_all; rules in codebase-facts/lints.md. Proof on the real file (guard removed from UNDERTOW, then restored, `git diff` empty):
`FAIL battle_util.c:2591 ABILITY_UNDERTOW: pushes a switch-in script but does not test ... before the push and never sets ...` (exit 1).
Trace: read only, no freeze found, nothing changed (codebase-facts/battle-engine.md).
