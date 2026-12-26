# C431: Dive-spot scene rows closed (R7 deadline) + dowildbattle soft lock

Hard deadline from C429 (6 deferrals). Both rows in `scripts/data/scene_releases.json` now point at playtests; 0 pending rows remain. No coord trigger moved, nothing retired.

## Engine facts used
- `overworld.c` GetAdjustedInitialTransitionFlags (~line 918): a warp onto `MetatileBehavior_IsSurfableWaterOrUnderwater` lands the player with PLAYER_AVATAR_FLAG_SURFING; onto an underwater map, UNDERWATER. The harness `warp` step therefore starts a surf scene in the water with no extra step. **No startSurfing step was added.**
- `field_control_avatar.c` FieldGetPlayerInput: tookStep is only set off forced-movement tiles; `field_player_avatar.c` DoForcedMovement sets runningState = MOVING, so a current that ends on a calm tile counts as a step there and runs that tile's coord event.
- Emerge (underwater → surface) needs FLAG_BADGE07_GET and a tile that is not MB_NO_SURFACING / MB_SEAWEED_NO_SURFACING; B underwater, then YES.

## Harness (src/emulator/)
- `expectSurfing: boolean` step, pure `checkSurfing(flags, want)` (PLAYER_AVATAR_FLAG_SURFING = 1 << 3, checked against include/global.fieldmap.h in the unit test). Failure message "surfing is no (gPlayerAvatar.flags 0x21), expected yes". README row added.

## Route 132 17,5 (The Elder's Current)
- Row 5 x=18..43 is MB_WESTWARD_CURRENT and stops on calm 17,5 (16,5 also calm). The run does not cross into ROUTE133 (ROUTE133 is west, downstream).
- Carry from 40,9: 40,9 → 37,9 → 36,8 → 35,7 → 33,6 → 31,5 → west along row 5 → 17,5. Player route (carry-aware BFS over Route132): Pacifidlog → Route132 79,15 → currents → calm pool 37-50 × 10-18 → 40,10.
- playtests/route132-elder-current-set-down.json: warp 40,10 (surfing), walk up once, wait; 3 boxes, FLAG_QUEST_ELDER_INVESTIGATED, on 17,5 still surfing, control; off to 16,5 and back: quiet.

## Route 126 10,38 (The Fog Beneath)
- The water body around 10,38 (407 tiles, includes the warm swimmer at 8,30) touches no map edge and no other surface water. It is reached by DIVE: Route126 20,25 (open sea, deep water) → Underwater_Route126 up column 20 → 20,19 (MB_NORMAL) → emerge onto Route126 20,19 inside the fog body → 15,19 → 14,20 → 12,22 → column 12 down → 10,38. The swimmer's "The opening is just south. Under the fog." stays true.
- playtests/route126-fog-beneath-dive-spot.json walks that whole chain; the scene plays Beat1, Beat2, LAPRAS cry, Beat3, then a Lv50 LAPRAS (run), FLAG_QUEST_FOG_INVESTIGATED, control, quiet re-entry.
- playtests/route126-fog-beneath-after-sky.json: FLAG_CAUGHT_RAYQUAZA_GUARDIAN set (thin fog, WEATHER_FOG_DIAGONAL); warp 13,38 in the fog body; the scene still plays. Intent: a quest started before the sky still ends.

## Unplanned: soft lock after two wild battles
- `dowildbattle` + `waitstate` in Route126_EventScript_DiveSequence (C200) and PacifidlogTown_EventScript_ElderQuestReturn (C192) froze the player forever after the battle (the Elder's Current could never complete: no MYSTIC WATER, no FLAG_QUEST_ELDER_COMPLETE). Both `waitstate` lines removed.
- playtests/pacifidlog-elder-corsola-turn-in.json: elder return → Lv45 Hoenn CORSOLA (run) → reaction, MYSTIC WATER, FLAG_QUEST_ELDER_COMPLETE, control.
- `scripts/check_scene_trainers.cjs` rule (10): waitstate as the next command after dowildbattle fails; selftest 18 planted cases (one fail plant, one clean). Verified the rule fails on the pre-fix Route126 script.

## C449: Route 132 becomes silence, then one box
- **Scene** (Route132_EventScript_DiveSequence): lock → music fades → MUS_ABNORMAL_WEATHER over a still sea → one box "The coral below is stone.\nSomething in it moved." → fade → MUS_SURF → release. Route132_Text_DiveSpot replaces Beat1-3 (nine pages). Trigger, flags and map.json unchanged.
- **Music bug, proven:** on the pre-C449 ROM MUS_ABNORMAL_WEATHER was playing again after a wild battle in all three scenes (Route 132, 126, 131). All three now use `playbgm ..., FALSE` and play MUS_SURF after a battle. Cause: failure-patterns.md.
- **Measured** (frames from the lock): music stops at 70, the eerie song starts at 133, the box opens at 173 (plan expected about 165). `arrive` started at +20: firstBoxFrame 153, 1 box, 1 page, soundsBeforeFirstBox [MUS_ABNORMAL_WEATHER], framesToControl 371, bgm MUS_SURF.
- **Frames looked at:** still-a (+20) and still-b (+50) have different wave tiles, and the mount sits at -3 and -2 px; over the whole stillness it bobs through 0 to -4 px. The box is readable, two lines on one page, and nothing suggests a battle.
- **Human-only:** whether players feel watched, or think the game froze.
- **Elder:** "The thermal vents must have" → "Heat from the deep must have" (PacifidlogTown_Text_ElderCorsolaReaction), since no scene names the vents any more.
- **From reading, not measured:** Route 126 and 131 still end on `fadedefaultbgm`, which picks the map's own song, so a surfer hears the route theme there until the next battle or map.
- **Playtests:** route132-elder-current-music-clears (new); route132-elder-current-set-down, route126-fog-beneath-dive-spot, route131-shimmer-surf-releases (updated).

## C450: Route 131 becomes one second of night
- **Scene** (Route131_EventScript_ShimmerSequence): lock → fade to black → SE_SHINY in the dark → fade back → one box "For a second there were\nstars." → release. Route131_Text_Shimmer replaces Beat1-3. Trigger, flags, map.json and the Resonance scene on the same tile unchanged. No music command is left in it.
- **Measured** (frames from the lock): fully black 17 to 124 (1.8 s), box at 177, so `delay 40` stays. Text report: 3 boxes / 10 pages / 19 presses before, 1 / 1 / 1 after.
- **Music, proven on the pre-C450 ROM:** MUS_SURF plays before the old scene, and MUS_ROUTE119 is still playing 240 frames after it. So `fadedefaultbgm` did leave a surfer with the route theme (C449 had only read that from the code). The new scene has MUS_SURF before it, straight after it and after a wild battle.
- **Frames looked at:** route131-night is fully black; route131-one-box shows both lines on one page.
- **Mossdeep researcher:** the first page is now "Stars? In broad daylight?"; the rest is unchanged. New playtest mossdeep-signal-turn-in (seeded, because the researcher wanders).
- **Route 132 stillness verdict: PASS.** route132-still-a and -still-b, looked at in C450: the wave tiles differ over the whole sea and the mount sits a pixel apart, and the pause comes after `fadeoutbgm`. Whether players feel it as held breath is human-only.
- **Human-only:** whether a player takes the blackout for a map change or a crash.
- **Left as is:** the researcher's reminder still says "Look for a spot where the air shimmers", and the scene no longer shows a shimmer. A later Resonance line says "where you found the shimmer" too. Both are added to the C451 spec ([c450-specs.md](c450-specs.md)).

## C451: Route 126 becomes a cry in the fog
- **On the way** (Route126_EventScript_FogCry, row 34, x 5-16, VAR_TEMP_3): one LAPRAS cry once per map entry, no text, only while the quest is started and not investigated. Control is back 97 frames after `arrive` starts. SwimmerQuestOffer re-arms VAR_TEMP_3, since crossing the line before the quest spends it.
- **At 10,38** (Route126_EventScript_DiveSequence): lock → music fades → silence → cry → `delay 60` → one box "The water turns warm.\nSomething big comes up." → Lv50 LAPRAS. Route126_Text_DiveSpot replaces Beat1-3. **Measured** (frames from the lock): cry at 132, box at 238 (budget 360), so neither delay was cut. Text report: 3 boxes / 6 pages before, 1 / 1 after. MUS_SURF after the battle.
- **Swimmer order**: an unreported LAPRAS comes before the post-Rayquaza line; before C451, settling Rayquaza first closed the quest for good. Return is 2 pages, Done is 1.
- **Fog**: full fog is EVA 12 / EVB 8. `special ThinHorizontalFog` takes it to **6 / 12** (THIN_FOG_EVA/EVB, field_weather_effect.c). Sampled every frame: 98 frames, one step at a time, never back up; control returns at 161. WEATHER_FOG_DIAGONAL is saved and now draws at the same 6 / 12 (it was 12 / 8, so the post-Rayquaza fog is thinner too). Opening and closing the BAG keeps 6 / 12.
- **Screenshot verdict: PASS.** before → during → after are plainly lighter at each step (the waves and rocks come back), reentry matches after in strength, and the player and swimmer sprites look normal. The fallback 4 / 14 was not needed.
- **Mossdeep researcher**: the reminder is one page, "ROUTE 131. Head for the middle / of the route, on the north side."; the Resonance offer says "saw the stars."
- **Lint `make check_box_budget`** (in check_all; limits in scripts/data/box_budgets.json). Planted break, a second page on Route131_Text_Shimmer: `FAIL Route131_EventScript_ShimmerSequence: 2 pages, limit 1` and `2 A-presses, limit 1`, exit 1. Restored: `6 scenes, 0 failures`, exit 0.
- **Human-only:** whether the first cry reads as "something is out there" or as an ordinary wild cry.

## v3.20 miss signal
Written into strategy-notes.md under the "Home never mentions the saga" invariant (human-only).

## Index row
C431 | src/emulator/playtest.ts + playtest.test.ts (expectSurfing), pokeemerald/playtests/README.md, data/maps/Route126/scripts.inc + data/maps/PacifidlogTown/scripts.inc (waitstate removed), scripts/check_scene_trainers.cjs (rule 10), scripts/data/scene_releases.json (2 rows covered), playtests route132-elder-current-set-down / route126-fog-beneath-dive-spot / route126-fog-beneath-after-sky / pacifidlog-elder-corsola-turn-in (new), memory strategy-notes (row 431-433, v3.20 miss signal), failure-patterns
C449 | data/maps/Route132 + Route126 + Route131 + PacifidlogTown scripts.inc, src/emulator/playtest.ts + sound.ts + state.ts + sweep.ts and their tests (expectMusic, skipEmpty, closeWins), pokeemerald/playtests/README.md, playtests route132-elder-current-music-clears (new) + route132-elder-current-set-down / route126-fog-beneath-dive-spot / route131-shimmer-surf-releases (updated), scripts/data/experiments/winona-sun-reader.json + winona-sun-masher.json (new)
C450 | data/maps/Route131/scripts.inc, data/maps/MossdeepCity_SpaceCenter_2F/scripts.inc (one page), scripts/report_scene_boxes.cjs (new), Makefile (report_scene_boxes), playtests mossdeep-signal-turn-in (new) + route131-shimmer-surf-releases (updated), memory c450-retellings + c450-specs (new)
C451 | data/maps/Route126/scripts.inc + map.json (12 row-34 triggers), data/maps/MossdeepCity_SpaceCenter_2F/scripts.inc (two lines), src/field_weather_effect.c + include/field_weather.h + data/specials.inc (ThinHorizontalFog), scripts/check_box_budget.cjs + scripts/data/box_budgets.json (new), scripts/data/scene_releases.json (12 rows), Makefile, playtests route126-fog-cry-on-the-way / route126-fog-thins-at-turn-in / route126-fog-turn-in-after-sky / mossdeep-signal-reminder (new) + route126-fog-beneath-dive-spot / route126-fog-beneath-after-sky (updated)
