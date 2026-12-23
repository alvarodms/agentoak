# v3.24 "Let it sleep" (built C445, Route 121, Hours 8-10)

A Poochyena asleep in the tall grass by the Mt. Pyre turn. Wake it for good (two presses) or leave it; either result stays on screen. No text, sound, reward or comment. Vision, hypothesis, miss signals: strategy-notes.md "v3.24 Let it sleep".

## States
| State | On the bed |
|---|---|
| not woken, VAR_MT_PYRE_STATE 0 | one sleeper, S 27,8 (LOCALID_ROUTE121_SLEEPER, FLAG_TEMP_1) |
| not woken, VAR_MT_PYRE_STATE >= 1 (after the theft) | two, nose to nose: S + C 26,8 (LOCALID_ROUTE121_SLEEPER_FRIEND, FLAG_TEMP_2). A press only makes that one stir |
| FLAG_ROUTE121_SLEEPER_WOKEN (0x43) | nobody, ever; the bare bed stays |
- Before the theft: press 1 stirs and sets VAR_TEMP_1 (forgotten on every map load); press 2 on the same visit wakes it. The standing one is its own object (LOCALID_ROUTE121_SLEEPER_AWAKE, OBJ_EVENT_GFX_POOCHYENA, FLAG_TEMP_3).
- Setup runs in Route121_OnTransition (the map had no map scripts before). The 3 objects are the last rows of map.json, so older indexes did not move.

## Tiles (measured: scripts/check_scene_approach.cjs, map_scan, a one-off rule scan)
- **S 27,8, C 26,8**: the only tall-grass pair on x 18-54, y 6-14 that met every spec rule. On screen for 15 tiles in a row on the walk west edge → pier (40 steps) and 4 on pier → east edge (67 steps, from 30-33,12). Blocking both cuts nothing off and makes neither walk longer.
- Neighbours of S: 27,7 and 28,8 (tall grass, reached from every entry), 26,8 (before the theft only), 27,9 solid (fence). Neighbours of C: 26,7 and 25,8 (tall grass), 26,9 solid.
- **Bed**: 26,8 and 27,8 baked to plain grass 0x001. They were the corner of the patch, so in the first screenshots the sleeper stood on open ground with no hollow. **Added beyond the spec**: 27,7 28,7 28,8 baked from plain to tall grass 0x00D, so the gap has grass on three sides and the fence below. Rows 5-6 of the road did not change.
- Rejected: 23-26,6-8 pairs (x=25 is the grunt trigger column, or no plain neighbour, or 0-2 tiles in view from the pier); 45-51,8-10 and 38-46,12-14 (never on screen on the walk to the pier; rows 12-14 are also under 8 tiles from the south edge); 18-23,10 (blocking them cuts off 23,10, the hidden HP UP).
- The Aqua grunts present (before VAR_ROUTE121_STATE 1) seal the pier turn: run the approach report with `--hide FLAG_HIDE_ROUTE_121_TEAM_AQUA_GRUNTS`.

## Exits
- A (player on 27,7 or 28,8): left 10 along row 8 to 17,8, first 3 steps slow.
- B `SleeperLeavesAround` (player on 26,8, in its way; reachable, so it stays): up 1, left 10 along row 7 to 17,7.
- Frames, A press to control: stir about 90. Wake about 310 on route A, about 330 on route B (limit 420, enforced through `arrive.maxFrames` minus the screenshot waits).

## Sprites
- Reclaimed gfx ids 77 / 78 (UNUSED_MAGNEMITE_DOLL / UNUSED_SQUIRTLE_DOLL) → OBJ_EVENT_GFX_SLEEPING_POOCHYENA / _FLIP; both doll PNGs deleted. One pic table, frames 0 exhale, 1 inhale, 2 head up. Sources: `graphics/object_events/pics/misc/sleeping_poochyena_{0,1,2}.grid`, palette poochyena.pal.
- **The spec's grids failed the readability gate** (smooth dome + black eye line on dark fur 6 = a grey stone or a mouse at 1x). Redrawn, same pose: pointed ears, face in light fur 5 so the closed eye shows, a tail outlined round the front, notches on the back. Reads as a sleeping dog from 21,7 on the road.
- Animation: `sAnimTable_SleepingPoochyena(Flip)` holds only the 4 FACE_* rows. South/west/east breathe (48/32 frames, mirrored one 56/28), north = head up.
- Confirmed in screenshots 24-48 frames apart, before and after a stir: MOVEMENT_TYPE_NONE keeps breathing, and `turnobject` under lockall keeps it breathing after releaseall. Never `applymovement` a sleeper.

## Playtests (7)
Full suite C445: 343/343. route121-sleeper-wake, -left-alone (surfs in from Route 122), -walked-past, -woken-after-theft, -asks-again, -other-side (route B), -with-grunts. All walk in over a connection. Every absence is checked from beside the bed.

## Files
Route121/map.json + scripts.inc, data/layouts/Route121/map.bin, flags.h, event_objects.h, object_event_{graphics,pic_tables,graphics_info,graphics_info_pointers,anims}.h, 3 grids + 3 PNGs, scripts/check_scene_approach.cjs (new), scripts/beats.json, scripts/lib/beats.cjs (MIN_ROWS 31), 7 playtests, memory/claims.json.
