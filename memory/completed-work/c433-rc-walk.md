# C433: Release-candidate walk, unturned branch (partial)

No ROM change. Harness + 3 chained playtests. Suite 305/306 (rc-u-3-mossdeep fails, playtest error, issue #228).

## Harness (src/emulator/)
- `setFlag: {FLAG_X: bool}` (playtest.ts; session.setFlag, state.ts flag-bit helper): saved flags only, FLAG_TEMP_* refused by schema; refused while a field script runs; follow with `warp` so hide flags/ON_TRANSITION apply.
- `arrive: {label, maxFrames?=1800}` (playtest.ts arrive/summarizeArrival; sound.ts sampleBgmPlayer, soundNames, startedIds): report-only. Taps A while a script runs until the player has control (held 30 frames) or a battle starts; logs boxes, SE/cry/BGM starts, party HP before/after → report.json `arrivals[]` {firstBox, boxes, boxTexts, lastSoundBeforeControl, sounds, bgm, silentHeal, framesToControl, battle}. Fails only on no control + no battle (freeze). Transcript marker `[arrive: label]` is filtered by messageBoxes.

## Chain (unturned: FLAG_ROUTE104_SKEPTIC_TURNED clear; party Lv60 SALAMENCE/METAGROSS/MANECTRIC/WAILORD, NOT a difficulty reading)
- rc-u-1-fortree (PASS, saves rc-u-fortree): Route 119 → Fortree 0,8 (0 boxes, no dolls) → charm-keeper sighting (first box "Stop! Nobody climbs to FORTREE…", 2 turns) → PC heal (person attached) → Winona warp to 15,3 (4 turns, 0 faints) → 6 badge boxes → Scott call at 25,5 → peg area 5,7 empty. Kecleon bridge via setFlag (DEVON_SCOPE, KECLEON_FLED, HIDE_KECLEON).
- rc-u-2-mt-pyre (PASS, saves rc-u-pyre): setVar VAR_MT_PYRE_STATE 0, warp summit 23,8; theft = 4 boxes then control (2642 f); lantern on screen from 23,12.
- rc-u-3-mossdeep (FAIL at step 123): 40,22 → PC heal → Tate & Liza 2 turns 0 faints → clifftop empty (correct without 0x35) → Space Center walk-in → Steven tag 7 turns, 1 faint (MUK ICE PUNCH) → "I looked back.\nYou were still there." → warp 64,16 → on foot to Steven's house BLOCKED at 34,11 by POKEFAN_F (obj 3, 32,12 WANDER_AROUND ±1). Never reached HM08/shelf/saveSegment.

## Rubric results so far (Hours 6-13)
- No freeze, no save contradiction, no silent heal (both heals had a nurse). Every arrival: first box is a person, never narration.
- Not done: Sootopolis → Victory Road segments, the turned branch (Fortree dolls/WREN, Mossdeep charm beat), pacing chart, ranked patch list.
- Tone candidates (unranked): Winona's intro is one long 5-paragraph box chain right before the fight; Pyre theft is 4 boxes back to back; badge ceremonies 6 boxes each.

## Lessons
- Hand-planned walks need wanderer avoidance: all 3 mid-cycle Mossdeep/Fortree blocks were NPCs (sailor 38,12, pokefan 32,12) or the Kecleon. The /tmp path.cjs BFS used (map_reach + avoid list) was lost with /tmp → tech-debt 433b.
