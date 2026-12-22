# v3.22 "Catch me" (built C442, Route 117)

Wordless, optional chase with a playful Skitty. Vision, hypothesis, miss condition: strategy-notes.md "v3.22 Catch me".

## Where, and why row 17
- Scan (rows 0-19, shifts -2..+2). Rows 7 and 12: lane blocked (Anna and Meg's sight tiles 42-43,7; trees). **Row 8: the lane is clear, but no tall grass is reachable within 8 steps** (nearest is 34,17, at least 17 steps from 42,8). Row 15: grass in 8 steps, but no path B without walking down Dylan's patrol row. Row 17 at shift -2 satisfies every rule.
- Row 17 is the bottom of the lower sand road: the sand forks near the 49,12 sign and runs back west on rows 15-17 to x 34. **Limit:** a player who stays on the upper road (rows 7-10) never sees Skitty; the screen shows rows y-4..y+5, so it appears from row 12 down.
- **Second gap (reflection probe C442, ROM-confirmed):** upper road to 37,8, down to 37,15, east on row 15 to 48,17 crosses no T1 tile. Skitty is still at 49,17, VAR_TEMP_1 = 0; A plays the cry and nothing else (SkittyNotYet), flag stays unset, control returns. Crossing column 51 eastward afterwards does start the chase. None of the 7 playtests covers this route. Fix planned C443 (strategy-notes roadmap).
- Elevation 3, all sand/grass, c0. Dylan (TRAINER_DYLAN_1) patrols row 16, x 30-46: beside the lane, never on it. Row 18 is the way past; its tiles (0x00F) are drawn under tree tops.

## Tiles
| | Tile | Trigger |
|---|---|---|
| W0 | 49,17 | T1 (VAR_TEMP_1 = 0): column 51, y 13-17, **plus row 14, x 47-50** |
| W1 | 45,17 | T2 (= 1): column 47, y 13-18 |
| W2 | 42,17 | T3 (= 2): column 44, y 13-18 |
| W3 | 40,17 | waits (= 3); 4 = no chase |
- The row-14 tiles are an addition to the plan: the natural way in comes down past the sign at x 48-50, west of column 51, and would have reached Skitty without a bolt.
- Path A (player north, south or east): left x6 to 34,17. Path B (player on 39,17, VAR_FACING DIR_EAST): down, left x6 to 34,18.
- OnTransition: chase only if player x >= 57 (walk-in from Mauville) and FLAG_ROUTE117_SKITTY_TAGGED (0x41) is unset; else FLAG_TEMP_1 hides it and VAR_TEMP_1 = 4.
- `copyobjectxytoperm` after each bolt keeps the position when Skitty unloads and respawns.

## Measured (frames to control, limits 150 / 260)
Bolt 1: 70. Bolt 2: 79. Bolt 3: 59. Ending from the west: 124 after the cry starts (under 150 from the A press). 0 boxes everywhere. No delay was shortened.

## Playtests (7)
-chase (east), -tag-from-west (enters from the north over 48,14; T2 at 47,14, T3 at 44,15; path B), -leave-midway, -ignored (unloads at 37,7, still at 40,17 after), -not-again, -from-verdanturf (boots at 38,17), **-dylan-midway** (added: Dylan loads only after bolt 2 and can fight the player mid-chase; Skitty is still at 42,17 afterwards and bolt 3 plays). The other six mark Dylan, Isaac and Maria defeated.

## Screenshots (all opened C442)
Skitty is on screen after every dash, on sand, correct pink colours, facing right. The heart reads clearly above it. From the north (48,14) it is near the bottom of the screen but whole. At 52,16 and on row 18 the player is mostly hidden by tree tops (vanilla tiles), not Skitty. On path B Skitty runs row 18, so it is hidden by the same tree tops: it reads as diving into the trees.

## Harness notes
- `arrive {maxFrames: N + 30}` enforces "control within N frames" (it needs 30 idle frames to call it control).
- Put `expectCry` right after the `press A`, before `arrive`: a cry already finished with the same tone as the last one is not seen as new.
- `expectBoxCount` counts the `[no cry: ...]` note of a preceding `expectNoCry`, so check boxes first.
- An object that patrols from off-screen (Dylan) loads at its start tile only when the player comes near.
