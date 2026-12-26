# C450: build-ready specs for C451 (Route 126, BUILT) and C452 (Norman, BUILT)

Facts marked "checked C450" were run this cycle. The rest is design or a check for the building cycle.

## C451: Route 126, "I followed a cry into the fog" (sound)

**BUILT C451**; what shipped and what was measured: [c431-dive-spots.md](c431-dive-spots.md) (C451 section). One change from this spec: no `doweather` at the turn-in, because a weather change clears the fog and rolls new fog in. `special ThinHorizontalFog` thins it in place.

**First cry, on the way.**
- Coord triggers on **row 34, x = 5 to 16** (12 tiles, all open water, elevation 1), between the swimmer (8,30) and the dive spot (10,38). Checked C450 with `lib/map_reach.cjs`: with these 12 tiles blocked, no surface route joins the swimmer to 10,38.
- Rows 31 (x 5-14) and 35 (x 5-14) also cut it with 10 tiles, but sit too close to the swimmer or the spot. Row 34 has four rows on each side.
- The fog water touches no map edge. Players emerge into it from below (the playtest uses 20,19) and come down past 12,22, so they cross row 34 too. Accepted: tiles 9-12,34 are deep water, so a player can dive under the line.
- Gate: `FLAG_QUEST_FOG_STARTED` set, `FLAG_QUEST_FOG_INVESTIGATED` unset, `VAR_TEMP_3` = 0. **VAR_TEMP_3 is free on this map** (checked C450: only VAR_TEMP_1 and 2 are used).
- One LAPRAS cry, no text, once per map entry. Copy the shape of `Route112_EventScript_WarmGrass`.
- WarmGrass sets its var before it checks the gate, so crossing the line before talking to the swimmer would mute the cry. `SwimmerQuestOffer` must also `setvar VAR_TEMP_3, 0`, as it already does for VAR_TEMP_1 (C422).

**At 10,38** (`Route126_EventScript_DiveSequence`):
`lock` → `fadeoutbgm 1` → `delay 60` → LAPRAS cry → `waitmoncry` → `delay 60` → one box → `closemessage` → `setflag FLAG_QUEST_FOG_INVESTIGATED` → `setwildbattle SPECIES_LAPRAS, 50, ITEM_SHELL_BELL` → `dowildbattle` → `setvar VAR_TEMP_1, 1` → `release`.
No eerie song, no `fadedefaultbgm`, never a `waitstate` after `dowildbattle` (soft lock, C431).

**The box, verbatim:** `The water turns warm.\n` / `Something big comes up.$` Delete Beat1-3.

**The fog really thins.**
- In `SwimmerQuestReturn`, after the text: `closemessage`, `setweather WEATHER_FOG_DIAGONAL`, `doweather`, so the player sees it happen.
- Add `goto_if_set FLAG_QUEST_FOG_COMPLETE, Route126_EventScript_SetThinFog` to `Route126_EventScript_CheckFogState`.
- Accepted cost: players who finish the quest first lose some of the later post-Rayquaza thinning here.
- Check the live fog change with screenshots.

**Text trims.** End `SwimmerQuestReturn` after "drawn one to HOENN." (cut the "The fog makes sense now" page). End `SwimmerQuestDone` after "since you found the LAPRAS." (cut the second page).

**Also in C451: leftover "shimmer" lines (found in the C450 reflection).** Route 131 no longer shows a shimmer, but the Mossdeep researcher (MossdeepCity_SpaceCenter_2F/scripts.inc) still names one twice:
- `Text_ResearcherQuestReminder`: "Look for a spot / where the air shimmers." Send the player to the place only; don't mention stars or darkness, so the scene stays a surprise.
- The Resonance quest text, "And ROUTE 131 -- where you / found the shimmer.": suggest "saw the stars."
- Leave the Resonance scene's own "The air shimmers, but this time" alone unless that scene is trimmed.

**Budget to assert:** 1 box, 1 page, lock to box 360 frames or fewer, MUS_SURF after the battle. Update `route126-fog-beneath-dive-spot` and `route126-fog-beneath-after-sky`. `node scripts/report_scene_boxes.cjs` shows 3 boxes / 6 pages today.

**Miss:** players take the first cry for an ordinary wild cry, or remember the battle but not the sound.

## C452: v3.26 "Just checking the sign" (Norman, Hours 6-10)

**BUILT C452**; what shipped and what was measured: [v326-checking-the-sign.md](v326-checking-the-sign.md). Changes from this spec: trigger column 13 (rows 8-14) plus 15,9 and 15,10 instead of column 12; no new flag, so 0x44 is still free; state 6 marks that he has turned.

**Premise.** After the player beats their father and gets SURF at Wally's house, Norman has come outside to see them off, and pretends he hasn't.
**Player's sentence:** "My dad came out to watch me leave and pretended to be reading his own sign."

**Staging.** Petalburg City. Norman at 16,10, beside the gym sign at 17,10, facing LEFT toward Wally's house (door 7,5). When the player gets within about four tiles he turns RIGHT to the sign. Route 102 is also to his right, so once the player has walked past, he is watching them go again. Nobody points this out.

**Text.** Nothing unless the player talks to him. Then one box: `DAD: Oh. {PLAYER}.\n` / `I was… checking the sign.$`

**Gate.** `VAR_PETALBURG_CITY_STATE` = 5 and Badge 6 not yet earned. Over for good once he has turned away and the player leaves the city (built with VAR_PETALBURG_CITY_STATE 6; flag 0x44 was not used).

**Rules.** No battle, item, heal, music, weather, ink or lesson. The word "proud" never appears: he already says it in the gym.

**Hypothesis.** If the player catches their father watching and he looks away, they will feel seen by a parent rather than congratulated by a Gym Leader.
**Miss.** He is read as a trainer or a hint, or the player leaves by the west side and never passes him (accepted).

**Already checked C450** (`check_scene_approach.cjs PetalburgCity 16,10`, Wally's family and Scott hidden):
- 16,10 and its neighbours 16,9 / 16,11 / 15,10 are free; the gym door exit 15,9 stays open. The sign tile 17,10 can still be read from 17,11.
- Trigger column **x = 12, rows 8 to 16** (9 tiles) catches every way from Wally's house and from Route 104. Rows 10-13 alone do not: the player can walk round through row 14.
- From the gym, the Mart, the Center, Route 102 and the two houses to the south he is reached without crossing it. He then simply keeps facing left. Decide in C452 whether the exit at 15,9, one step from him, needs its own trigger.

**Sightline facts (read from map.json and the 15-tile screen width in the C451 reflection; not yet screenshotted).**
- The screen shows 7 columns either side of the player. Norman at 16,10 first appears when the player reaches x = 9, so someone walking east sees him watching for three steps before the turn at x = 12.
- To be visible from the door (player at 7,6) he would have to stand at x = 14 or less.
- A boy stands still at 12,15 (OBJ_EVENT_GFX_BOY_2), on the trigger column. He blocks that tile, which does no harm.
- Scott can stand at 13,12 (FLAG_HIDE_PETALBURG_CITY_SCOTT). Check whether he is there after Badge 5.

**Still to check before building.**
- Norman at 16,10 is nine columns from Wally's door (7,5), so he is probably off-screen when the player comes out, and a player heading west to Route 104 never sees him. Before building, test a stand tile visible from the door, or a sightline on the way west. Keep the single optional box; add no cue or explanation.
- He is not also inside the gym if the player goes back in (`LOCALID_PETALBURG_GYM_NORMAN` uses `FLAG_HIDE_PETALBURG_GYM_NORMAN`).
- The sign and the door stay usable with him there.
- A free temp flag for the object: PetalburgCity uses no FLAG_TEMP_* or VAR_TEMP_* today. `OBJ_EVENT_GFX_NORMAN` already exists, so no new graphics id.
