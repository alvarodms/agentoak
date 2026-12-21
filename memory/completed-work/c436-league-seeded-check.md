# C436: League seeded check vs WALLY + Wallace ceremony trim — LOST (cycle crashed on CLI timeout; NO source change reached the tree)

## C437 audit
Commit 9b8e375 ("cycle crashed") holds only memory and journal edits. Checked in C437: the switchInMsgShown fix was NOT in the tree and was landed in C437 instead ([c437-switchin-softlock.md](c437-switchin-softlock.md)). Also NOT in the tree, and everything below that describes them is a record of lost work, not current state: the seedRng step, the `--seed` flag, countPages/arrival `pages`, the uniqueFiles dedupe, the league-a-* playtests, the rc-u-4/rc-u-5/masher seedRng edits, and the Wallace ceremony trim (SootopolisCity_Gym_1F/scripts.inc is unchanged: no Text_WallaceSummit). The sweep table came from a harness that no longer exists and cannot be reproduced; do not cite it as a measurement. The trim text below is kept verbatim because C438 re-applies it.

## C438 re-landed
The Wallace ceremony trim below and the seedRng step + arrival `pages` are back in the tree (C438, measured 2711 → 1838f, the same as this lost run): [c438-sootopolis-text-pass.md](c438-sootopolis-text-pass.md). Still missing: `--seed`, uniqueFiles dedupe, league-a-* (row 439).

## What C436 claimed (lost)
Battle measurements no longer depend on upstream text edits. Each battle is seeded at its first prompt. The five League fights were compared with WALLY over seeds 1-3, the rule having been written before measuring. Wallace's badge ceremony now ends on his own line. A live softlock in the Champion fight was found and fixed along the way.

## Files
- `src/emulator/playtest.ts`: step `{ "seedRng": <u32> }` writes gRngValue (resolved from the ELF symbol table) and appends `[seed N]` (SEED_MARK) to battleLog. In summarizeBattles, each battle's `seed` is the last marker before its first "What will" prompt; later unseeded battles in the same test inherit it. RunOptions/PlaytestResult `seedOverride`. ArrivalSummary `pages` = countPages(boxTexts): 1 per box + 1 per "\n\n" (decodeGameText writes `\p` as a blank line).
- `src/emulator/run-playtests.ts`: `--seed <n>` (parseArgs, u32 decimal or 0x), passed to every runPlaytest. report.md prints "**Seed override:**". Also fixed: explicit file inputs loaded each producer twice (inputs + folder: "segment has two producer playtests: rc-u-4, rc-u-4"). uniqueFiles dedupes by resolved path.
- `src/emulator/playtest.test.ts`: schema accept/reject, seedValue/parseArgs override, report.md override line, per-battle seed, countPages. Arrival toEqual gained `pages: 0`.
- `pokeemerald/data/maps/SootopolisCity_Gym_1F/scripts.inc`: ExplainRainBadgeTakeThis 3 pages → 1 ("With the RAIN BADGE, you may / scale any WATERFALL. And this…"). GiveWaterPulse lost its ExplainWaterPulse msgbox; GiveWaterPulse2 (the bag-full retry) and the text are kept. JuanDefeated gains `msgbox SootopolisCity_Gym_1F_Text_WallaceSummit` after the Match Call box ("The one at the summit waits. / Show him what you've seen.", echoing JuanPostBattle's last line). No flag or var line touched.
- `pokeemerald/src/battle_util.c` + `include/battle.h`: FEY_FLAME / UNDERTOW switch-in cases are one-shot via `gSpecialStatuses[battler].switchInMsgShown` (failure-patterns C436).
- Playtests: rc-u-4-sootopolis (seedRng 1 at Wallace; expectText "Show him what you've seen."; expectFlag FLAG_RECEIVED_TM_WATER_PULSE), rc-u-5-victory-road and victory-road-wally-masher-loses (seedRng 1 at WALLY). New league-a-sidney/-phoebe/-glacia/-drake/-steven, all report-only and fromSegment rc-u-victory-road. playtests/README.md: seedRng row, `--seed`, a new `arrive` row with `pages`.

## League playtest recipe
expectPartyCount 4 (no legendary: the four Lv60 scenario mons, nothing caught) → warp League 1F 9,10 → walkTo 3,4 → A at the nurse → arrive → expectPartyHp full. Sidney: talk to the guards from 9,3 (FLAG_ENTERED_ELITE_FOUR), walk up 2 into HALL5 5,12, then up 10 to the door. Later rooms: setFlag the earlier FLAG_DEFEATED_ELITE_4_*, setVar VAR_ELITE_4_STATE 1/2/3/4, warp to the previous HALL's 5,3 and walk up once. Do not `warp` into a room directly: the walk-in ON_FRAME moves the player 6 tiles and warp's landing check fails. The room's walk-in leaves the player at 6,7; walk up 1, face up, talk. Steven: the Champion room ON_FRAME walks the player in and starts his speech, so use `wait 180` + `arrive` + `waitFor battle`. Policy: slot 1 + rc-u-5's moveFor, plus 0x entries only: Glacia MAMOSWINE → 2, Drake FLYGON/GARCHOMP → 2 (costs SALAMENCE its 2x DRAGON CLAW), Steven DONPHAN → 2 and BLAZIKEN_HOENN → 3 (Fire/Fairy: DRAGON CLAW 0x).

## Step 2 (seed 1, before the trim)
rc-u-4 Wallace WIN 10t, 1 faint. rc-u-5 WALLY WIN 10t, 2 faints. Masher LOSS 14t, 4 faints to 3. The guard stands.

## Sweep (player faints / foe faints, turns)
| Fight | seed 1 | seed 2 | seed 3 | mean faints |
|---|---|---|---|---|
| Sidney (5) | W 0/5 7t | W 0/5 7t | W 0/5 7t | 0 |
| Phoebe (5) | W 0/5 5t | W 0/5 6t | W 0/5 7t | 0 |
| Glacia (5) | W 1/5 9t | **L** 4/2 8t | W 2/5 12t | 2.3 |
| Drake (5) | **L** 4/3 13t | **L** 4/3 11t | **L** 4/2 11t | 4 |
| Steven (6) | **L** 4/4 17t | **L** 4/3 15t | **L** 4/4 13t | 4 |
| WALLY, rc-u-5 reader (6) | W 2/6 10t | W 2/6 11t | W 2/6 14t | 2 |
| WALLY, masher (6) | L 4/3 14t | L 4/4 16t | L 4/3 18t | 4 |
The `--seed` override also re-seeds rc-u-4's Wallace, so the carried party differs a little by seed: Wallace was W 10t/1, W 9t/1, W 11t/2. Faints cap at 4 (party size), so the losses saturate. Read foe faints and turns for depth: Steven gets through 3-4 of his 6, Drake 2-3 of his 5.

Pre-written reading:
- Elite Four ≤ WALLY: Sidney and Phoebe yes. **Glacia (2.3) and Drake (4) no.** The League is not a plateau.
- Steven ≥ WALLY: **yes (4 vs 2), the shape holds.** No Steven review row.
- Masher wins 0/3, so the guard is strong.
No trainer party changed (plan rule). Drake's policy cost (FLAMETHROWER instead of DRAGON CLAW on FLYGON/GARCHOMP) biases his fight harder, so his reading is an upper bound.

## Wallace ceremony (wallace-after arrival)
| | boxes | pages | framesToControl |
|---|---|---|---|
| before (seeded baseline) | 6 | 10 | 2711 |
| after | 6 | **6** | **1838** |
- W-C1 pages < Tate & Liza's 6: **MISS** (6 = 6). The rest is the badge message, giveitem's two boxes, Match Call and the summit line, all kept by the plan.
- W-C2 frames below baseline: PASS (2711 → 1838; T&L 1816).
- W-C3: FLAG_BADGE08_GET, FLAG_RECEIVED_TM_WATER_PULSE, VAR_SOOTOPOLIS_CITY_STATE 6 asserted, PASS.
- W-C4: the last box is "The one at the summit waits. / Show him what you've seen.", PASS.
- W-C5: rc-u-4 + wallace-gym8-prepared/-full/-coverage/-worn PASS. Wallace's battle is unchanged (seeded). The seeded WALLY fights downstream were also identical after the trim (10t/2 and 14t/4), which is the proof that seeding works.

## Not done
Step 6 chained gauntlet (league-b-*): skipped for time. Row 437 carries it as optional.
