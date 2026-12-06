# v3.19 "Blackout" (designed C417; built C418; measured C420, shipped)

Spec checked against the code in C417 (engine facts with file:line now in the archive file). Built C418, measured C420.

## Premise
After the credits the New Mauville generator surges again. Mauville shakes when the player arrives; inside New Mauville it is dark, and three re-armed item-ball Voltorbs are now Lv62 ELECTRODE that roll into the player's path and use EXPLOSION. Each surge the player survives pulls the dark back one step; the red switch ends it with one offscreen laugh. Not about the ink: no notebook, Birch or match-call text, no names, one new line of text in the whole beat. Loud postgame set piece (creative 416); no still figure; not Victory Road or Ever Grande.

## Spec detail
Feasibility F1-F8 (engine facts with file:line), the beat scripts a-e and the feasibility table moved in C420 to [v319-blackout-archive.md](v319-blackout-archive.md).

## Gate, flags, vars
**ACTIVE** = FLAG_SYS_GAME_CLEAR AND VAR_NEW_MAUVILLE_STATE == 2 AND FLAG_GOT_TM_THUNDERBOLT_FROM_WATTSON AND FLAG_MAUVILLE_BLACKOUT_ENDED unset. A player who never finished the vanilla quest never sees the beat; the vanilla quest runs unchanged. Flags (Tier A, renamed in place in C418): **0x3F FLAG_MAUVILLE_BLACKOUT_ENDED**, **0x40 FLAG_MAUVILLE_BLACKOUT_ARMED** (set once, the first NewMauville_Inside ON_TRANSITION while ACTIVE; at that moment clearflag FLAG_DEFEATED_VOLTORB_1-3_NEW_MAUVILLE, which makes the existing lines 22-24 clear the three hide flags). claims.json next-free-flag moves to 0x41 in C418, not now. Vars: NewMauville_Inside VAR_TEMP_3/4/5 (surge triggers of balls 1/2/3), VAR_TEMP_6 (switch); VAR_TEMP_1/2 stay the vanilla barrier state. MauvilleCity VAR_TEMP_1 (frame surge; unused there today).

## Close criteria (pre-registered C417, before any measuring; verbatim)
- B1: Mauville dim on the first postgame arrival with ACTIVE true; vanilla brightness before game clear. **Amended C417 by F1 (fallback in force), as B1f:** the first postgame Mauville arrival with ACTIVE true plays the surge (SE_THUNDER heard, flash level 0, no text box); before game clear, no SE_THUNDER and VAR_TEMP_1 = 1.
- B2: NewMauville_Inside at flash 4 on entry; 3 after surge 1; 2 after surge 2.
- B3: each Electrode uses EXPLOSION on turn 1 (foeMoveByTurn).
- B4: the "habit" party (Lv60 ace lead, no Ghost/Rock/Steel/Damp in front) has at least 2 faints across the three surges.
- B5: the "prepared" party (a Ghost lead, e.g. DUSCLOPS or BANETTE) has 0 faints.
- B6: the button ends the beat, the laugh shows once, and re-entry stays lit.
- B7: whiteout mid-gauntlet: surges already survived stay survived, and the rest stay armed.
- B8: regression: a pre-game-clear New Mauville run is identical to vanilla (existing generator text intact).
- B9: `check_object_reach` and the new movement lint pass with the moved balls.
- Rule C389: at most one dial (the Electrode level) after measuring. **C417 prediction for the GD** (Gen 3 formula, IV 15, 0 EV, neutral, Explosion vs halved Def): Lv62 Electrode (Atk 76) hits a Lv60 SALAMENCE 153-181 of 193 HP, DRAGONITE 132-156/188, SWAMPERT 138-163/199, BLAZIKEN 172-203/175, SCEPTILE 183-216/163. Habit prediction at 62: lead survives surge 1, faints in surge 2, a frail slot 2 faints in surge 3 = **2 faints** (B4 borderline; EVs lower it). Lv66 makes Salamence a 1HKO. Prepared: 0.

## C418 build (as built; diff is the ground truth, the agent summary was empty)
- **Overrides of the spec above.** (1) Mauville surges on **arrival only**: `MauvilleCity_EventScript_BlackoutCheck` leaves VAR_TEMP_1 = 1 when `IsLastWarpFromMauvilleIndoors` (src/field_specials.c, `gLastUsedWarp.mapGroup == MAP_GROUP(MAP_MAUVILLE_CITY_GYM)`, i.e. gMapGroup_IndoorMauville). (2) **Entry omen**: NewMauville_Inside ON_FRAME `VAR_TEMP_7 == 0` → shake + SE_THUNDER + Electrode cry, no text; armed only while a ball is left (flash ≠ 1). (3) **Quiet switch**: the red switch has no shake; lights to 0, generator off, ENDED, one box. (4) Generic `SetWildMonMoves`. (5) Flash per entry = 4 minus survived balls, via `OneStepBrighter` subvar calls.
- **SE priority trap (found by playtest)**: ShakeCamera plays SE_M_STRENGTH (priority 4), which blocks SE_THUNDER (priority 3) on the same player; every shake is followed by `waitse` before `playse SE_THUNDER`.
- **Harness**: `expectFlashLevel` (SAVEBLOCK1_FLASH_LEVEL 0x30, unit-tested); summarizeBattle/summarizeFoeTurns now parse "Wild X used Y!" so foeMoveByTurn / faintCauses work on wild battles. battleRun NOT built.
- **Playtests (11)**: mauville-blackout-arrival-surge (B1f + Mart exit silent), -quiet-before-clear (B1f), new-mauville-blackout-dark-entry (B2 entry 4), -step-back-1/2/3 (B2 4→3→2→1 + B3 EXPLOSION t1, DUSCLOPS lead 0 faints each: B5 evidence per surge, not yet one run), -talk-ball, -laugh (B6), -whiteout (B7), -after-ended (beat e), new-mauville-vanilla-generator (B8). Suite 220/220.
- **Criteria status**: B1f, B2, B3, B6, B7, B8 PASS. B9 half: check_object_reach passes; the movement lint was cut (tech-debt 418). **B4 open** (C419), B5 needs one 3-surge run.
- **C419 parties** (set C418 reflection from the C417 prediction; GD may adjust BEFORE running, never after): **habit** = SALAMENCE 60 lead, SWAMPERT 60, BLAZIKEN 60, SCEPTILE 60, no Ghost/Rock/Steel/Damp; walk ring 1 → 2 → 3 with no heal (B4 PASS ≥2 faints). **prepared** = DUSCLOPS 60 lead + the same three (B5 PASS 0 faints). **damp** = QUAGSIRE 60 (DAMP) lead + the same three: evidence only, Explosion must fail and the Electrode must be KO'd. Dial if B4 fails: Electrode 62 → 66 (C417: Salamence 1HKO), once.

## C420 measurement (rules written before running)
- Parties (from C418, not adjusted). **habit** = SALAMENCE 60, SWAMPERT 60, BLAZIKEN 60, SCEPTILE 60. Lead types are Dragon/Flying, with no Ghost/Rock/Steel/Damp anywhere. **prepared** = DUSCLOPS 60, SWAMPERT 60, BLAZIKEN 60, SCEPTILE 60. **learner** = SALAMENCE 60, SWAMPERT 60, BLAZIKEN 60, SCEPTILE 60, DUSCLOPS 60. **damp** = QUAGSIRE 60 (ability DAMP), SWAMPERT 60, BLAZIKEN 60, SCEPTILE 60. No healing between surges.
- Seeds: s0 (no wait), s7 (`wait 7`), s23 (`wait 23`), each placed immediately before the walk onto ring tile 1.
- **B4 verdict:** PASS if the habit party has ≥2 total faints across the three surges on at least 2 of the 3 seeds.
- **B5 verdict:** PASS if the prepared party has 0 faints in one continuous 3-surge run.
- **Dial (rule C389):** if B4 FAILs at Lv62 AND report.json faintCauses attributes every habit faint to EXPLOSION, change the Electrode level 62→66 once. Then rerun every run below and record both tables. There is no second dial, even if B4 still fails at 66; a second failure goes to the retrospective as a finding.
- **Evidence only (no criterion):** learner faints, damp fizzle turn, whiteout count. A habit run cannot white out: it has 4 mons and faces only 3 one-time Explosions. Record whiteouts as "0 (by construction)". Read Cmd_checkteamslost/battle outcome code ONLY if some run unexpectedly ends in a loss.
- **Producer prediction (C420):** at Lv62 the habit party gets 1 faint on most seeds (SALAMENCE falls in surge 2, SWAMPERT survives surge 3), so B4 FAILs and the dial fires. At 66 it gets 2. Learner gets 0 at 62, 1 at 66. Prepared gets 0. Damp: "But it failed"-style Damp text on turn 1, then QUAGSIRE's EARTHQUAKE KOs the Electrode.

### C420 results (Lv62; the dial did not fire)
Runs: playtests/new-mauville-blackout-habit-s0/-s7/-s23, -prepared-run, -learner, -damp (one continuous run each, `warp` between rings; HP carries: habit-s0 SWAMPERT 16% after surge 2, then fainted in surge 3). Every player move = slot 2 (Lv60 default sets: SALAMENCE PROTECT/DRAGONBREATH/SCARY FACE/FLY, SWAMPERT TAKE DOWN/MUDDY WATER/PROTECT/EARTHQUAKE, BLAZIKEN BLAZE KICK/SLASH/…, SCEPTILE AGILITY/SLAM/DETECT/…, DUSCLOPS SHADOW PUNCH/WILL-O-WISP/…). **Slot 1 was a trap**: SALAMENCE's PROTECT (+3 priority) blocked all three EXPLOSIONs, 0 faints, a false result (first s0 run, discarded before pinning).

| run | seed | level | faints s1/s2/s3 | total | faintCauses | whiteouts | notes |
|---|---|---|---|---|---|---|---|
| habit | s0 | 62 | 1/0/1 | 2 | EXPLOSION ×2 | 0 (by construction) | s1 crit KOs SALAMENCE; SWAMPERT 16% after s2, falls s3 |
| habit | s7 | 62 | 0/1/0 | 1 | EXPLOSION ×1 | 0 (by construction) | SALAMENCE 38% after s1 (INTIMIDATE cuts the Electrode's Atk), falls s2; SWAMPERT 31% after s3 |
| habit | s23 | 62 | 0/1/1 | 2 | EXPLOSION ×2 | 0 (by construction) | SALAMENCE 43% after s1, falls s2; SWAMPERT falls s3 |
| prepared | s0 | 62 | 0/0/0 | 0 | — | 0 | DUSCLOPS "It doesn't affect" every surge, party 100% |
| learner | s0 | 62 | 0/0/0 | 0 | — | 0 | s1 SALAMENCE 36%; s2/s3 switchFor → DUSCLOPS (menu slot 5; SALAMENCE leads again after each battle), Explosion no effect |
| damp | s0 | 62 | 0 (surge 1 only) | 0 | — | 0 | turn 1: "QUAGSIRE's DAMP prevents Wild ELECTRODE from using EXPLOSION!", then EARTHQUAKE (slot 3) KOs it the same turn; outcome win |

- **B4 PASS** (pre-registered rule: ≥2 faints on ≥2 of 3 seeds): s0 2, s7 1, s23 2. Median 2. Thin: s0's 2 needs a surge-1 crit.
- **B5 PASS**: prepared-run 0 faints in one continuous 3-surge run.
- **Dial NOT applied**: the rule fires only on a B4 FAIL. Electrode stays Lv62 (scripts.inc untouched).
- **B9**: check_object_reach passes (C418); the movement lint is still deferred (tech-debt 418). Half.
- **All criteria**: B1f PASS (C418) · B2 PASS (C418 per surge; C420 one run 4 → 3 → 2 → 1) · B3 PASS (EXPLOSION turn 1 in all 13 C420 battles) · B4 PASS · B5 PASS · B6 PASS (+ the laugh frame is lit, below) · B7 PASS (C418) · B8 PASS (C418) · B9 half.
- **Pins** (the C411 regression floor): the habit/learner per-battle faints above are pinned min = max in each file.
- **Screenshots (opened)**: flash-4 (prepared-run, 25,15): a 48 px circle whose right half is the black east wall/void (x=26 wall 626, x≥27 vanilla void metatile 520), so it reads as deliberate dark inside a room, not a glitch. flash-3 / flash-2: full circles, the item balls beside the player visible, edges black. flash-1-from-ball-3 (15,10 → 16,10): a 72 px circle; the red switch (33,6) is far off-screen, so it cannot be seen or guessed from ball 3. Only from 33,7 (laugh flash-1-switch-unpressed) are the switch and the generator dome inside the circle. laugh-box-open (stopped on page 1 with `talk until`): the room is fully lit, with no dark ring while "Far above, someone laughed." is open. No `delay 30` was needed; scripts.inc untouched.
- **Harness (C420, src/emulator/)**: `warp` now watches the SE and cry players frame by frame while the map settles (`markStarts`, sound.ts), so an omen played during the warp counts for the next expectSound/expectCry. `summarizeBattles` splits at "Wild X appeared!" once the current battle has had a turn. A wild battle whose foe fainted (and no whiteout) has outcome "win". Without the split, three wild battles merged into one summary (index 0, 3 turns).

## Retrospective (C420)
Hypothesis: "habits are a liability, the dark is on purpose."
- **Did surge 1 KO the lead?** Only on s0, and only by a critical hit. On s7/s23 SALAMENCE kept 38-43%: its INTIMIDATE cuts the Electrode's Attack before the Explosion, a fact the C417 damage prediction left out. The habit cost arrives in surge 2 (the lead falls on all 3 seeds) and surge 3 (SWAMPERT on 2 of 3).
- **Learner vs habit:** learning is rewarded. 0 faints against 1-2: one switch to a Ghost after the first surge erases the beat's threat, and SALAMENCE keeps its 36%.
- **Producer prediction:** wrong where it mattered. It predicted 1 faint on most seeds → B4 FAIL → dial. Measured: 2/1/2 → PASS, no dial. Prepared 0, learner 0 at 62 and the Damp fizzle on turn 1 were right (the text is "prevents … from using EXPLOSION!", not "But it failed").
- **Dark on purpose:** the flash screenshots read as a deliberate ring of light, and the half-moon at flash 4 is the room's own wall. The laugh plays in full light.
- **For C421:** B4 passes by rule but is crit-sensitive (median 2, floor 1). Do not re-dial without a new pre-registered rule. Before pinning faints, read the lead's slot-1 move in battleLog (PROTECT/DETECT silently zero a surge). Multi-wild-battle playtests now get one summary per battle.
