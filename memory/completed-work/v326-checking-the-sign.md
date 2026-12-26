# v3.26 "Just checking the sign" (built C452, Petalburg City, Hours 6-10)

After Badge 5 and SURF, Norman stands outside his Gym facing the way the player comes from, and turns to his own sign when they get close. One box, only if spoken to. Vision, hypothesis and what must not change: strategy-notes.md, intent invariant "Norman at the sign".

## States (VAR_PETALBURG_CITY_STATE; no new flag or var)
| State | Outside the Gym |
|---|---|
| 0-4 | nobody |
| 5, Badge 6 not earned (set by the SURF gift in Wally's house) | Norman at 16,10 (LOCALID_PETALBURG_NORMAN, FLAG_TEMP_11, last object) facing LEFT |
| 6 (new; nothing else reads 5 or above) | he has turned RIGHT to the sign; gone the next time the city loads |
| 5 with Badge 6 | nobody; the triggers still fire on the hidden object, harmlessly, and set 6 |

- `SetupNorman` runs in OnTransition: sets FLAG_TEMP_11, clears it only for state 5 without Badge 6.
- `NormanTurnsAway` (9 coord triggers): turnobject + setobjectmovementtype + state 6. No lock, box, sound or "!". The template change keeps him facing right after he scrolls off screen and back (proven).
- `Norman` (press A): in state 5 he turns first, then 30 frames, then the box. No faceplayer.

## Triggers and tiles (measured with check_scene_approach.cjs)
- **Column 13, rows 8-14, plus 15,9 and 15,10**, all walkable, elevation 3. The C450 spec said column 12, rows 8-16; column 13 gives one more tile of looking, and row 14 is the last from which he is on screen.
- With row 15 closed, neither Wally's house nor Route 104 can reach any tile beside him without a trigger. The report prints 7 HOLEs at 16,11: all go through row 15 or lower, or come from the east or south. Intended: he keeps facing left until spoken to. Since C453 those 7 are the row's `acceptedHoles` in beats.json, and `make check_scene_approach` fails on any other.
- 16,9 can only be entered from 15,9 or 17,9. A player from the east who avoids the triggers gets as far as 14,9 and turns him on 15,9, the only tile in front of the Gym door.

## Sightlines (check_scene_approach.cjs --sight, shortest walks)
- Wally's house → Route 102: in sight from 9,13, for 15 tiles, 4 of them before he turns at 13,13. The walk uses row 13, never row 15, so the natural walk catches him.
- Wally's house → Gym: from 9,10, 4 tiles before the turn. Wally's house → Route 104: **never seen** (accepted, see below).
- Route 102, Center or Mart → the west: he is in sight for a while with his back to the player, and turns away from them again once they have passed him and reach column 13.
- Screenshots: at x=9 he is whole, at the right edge, facing left. He stands beside the Gym door, not in front of it.
- **Miss path to watch (C452 reflection).** West is not an odd choice: Route 104 → Route 116 → Rusturf Tunnel is a real way back to Mauville and on to Route 118, so some players will miss him for good reasons. The gate stays open until Badge 6, so anyone who comes back through Petalburg before then still gets him. Accepted for a quiet beat; don't widen the triggers for it.

## Playtests (4)
petalburg-norman-caught-looking (real SURF gift, walk out, turn, off screen and back, Route 102 and back), -talk, -gym-door-running (running, all 9 trigger tiles), -not-now (state 3; Badge 6).

## Also in C452
- Harness: `walk` takes `"run": true` (holds B; fails without FLAG_SYS_B_DASH).
- `check_scene_approach.cjs --sight`. Its entries now count only the part of a map edge the neighbour touches: Route 121's bottom left corner was wrongly an entry from Route 122.

## Files
data/maps/PetalburgCity/map.json + scripts.inc, scripts/check_scene_approach.cjs, scripts/beats.json, scripts/lib/beats.cjs (MIN_ROWS 33), scripts/data/scene_releases.json (9 rows), scripts/data/box_budgets.json (2 rows), playtests/README.md, 4 playtests, src/emulator/playtest.ts + playtest.test.ts, memory/claims.json.
