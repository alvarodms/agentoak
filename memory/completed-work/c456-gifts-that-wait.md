# C456: Gifts that wait

On a full Bag `giveitem` prints nothing and only sets VAR_RESULT to FALSE. A script that set its flag anyway lost the item for good.

## The pattern (copy it for every new gift)
`checkitemspace X, n` → no room: one line in character, `release`, `end`, nothing set. Then the speech, `giveitem X, n`, `goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull`, and only then `setflag`. The room check comes first so a player with a full Bag doesn't sit through the speech on every try.

## Gifts fixed
| Where (data/maps/…/scripts.inc) | Gift | Before |
|---|---|---|
| FallarborTown_CozmosHouse | PP MAX | lost |
| LittlerootTown_ProfessorBirchsLab | MASTER BALL; tracker stages 1-3 (3 RARE CANDY, 2 PP MAX, SHELL BELL); Reckoning PP MAX | lost |
| MeteorFalls_B1F_1R | 3 RARE CANDY | lost |
| Route119_WeatherInstitute_2F | LEFTOVERS | lost |
| ScorchedSlab | TM02 | lost only with 99 copies; result check only |
| ShoalCave_LowTideEntranceRoom | RARE CANDY (ex-Aqua grunt) | lost |
| SkyPillar_3F | Kaelen's DRAGON SCALE | lost. FLAG_HIDE_SKY_PILLAR_DRACONID unset after the win now means "the scale is still waiting"; every path has `release` |
| MossdeepCity_SpaceCenter_2F `_ResearcherQuestReturn` | 3 STAR PIECE + RARE CANDY | with one free slot, 3 more STAR PIECEs on every talk |
| MirageTower_4F, DesertUnderpass | fossils (vanilla) | KEY ITEMS pocket, so only a full KEY ITEMS pocket could lose one; no real save gets there |

- **Reckoning**: a full Bag skips the gift and the rest of Birch's talk goes on; it never blocks his quests.
- **Two gifts, one slot (Space Center)**: `additem` the first, `checkitemspace` the second, `removeitem` the first, all before he speaks.
- check_quest_chain: four Birch steps got `retryOn` Common_EventScript_ShowBagIsFull (a backstop the room check already avoids).

## Cozmo
The METEORITE is checked before Birch's quest. Before, starting the quest left it stuck in the Bag and TM27 out of reach; saves already in that state are repaired by talking to him. Refusing him leads straight into the quest text. The quest text is now a confession (6 pages, 6 presses with the item box; budget row in box_budgets.json, retired words "carbon dating", "CYCLICAL", "frequency resonance").

## Lint: check_gift_results (in check_all)
<!-- artifact: scripts/check_gift_results.cjs; scripts/check_gift_results_allowlist.json; grep:check_gift_results@Makefile -->
184 gifts, 40 key items/HMs exempt, 12 allowlisted. Selftest 15/15; removing ScorchedSlab's check FAILed, restored.
**Known loss (1)**: MysteryGiftScript_BattleCard's POTION, a vanilla Mystery Gift script. The other 11 rows were read and are safe (earlier space check, empty pocket, or too early in the game). Replay of a long speech on a full Bag (Space Center `_ResonanceComplete`, `_ResonancePostCheck`) loses nothing but is still there: tech-debt 456, second row.

## Harness (src/emulator/)
<!-- artifact: grep:function offBoxPages@repo:src/emulator/charmap.ts; grep:expectItemCount@repo:src/emulator/playtest.ts; playtests/mossdeep-signal-one-slot.json -->
- `talk` fails on a line drawn below the message box, only while sFieldMessageBoxMode is not 0 (other windows are skipped). Planted `\n…\n…\n` in Cozmo's text: "page 2 draws "I told them." below the message box". The whole suite then ran with 0 hits.
- `expectItemCount {item, count}`: ITEMS pocket only (SaveBlock1 +0x560, 30 slots).
- report.md has a Time column and "Ten slowest playtests".
- A scenario tile stops at x 127: boot nearer and `warp` (desert-underpass-fossil-bag-full).
- Wanderers: `seedRng` + `warp` before each talk. The seed that works depends on the map you warp from (Cozmo: 1 from his own house, 2 from the Scorched Slab).
- Filling pockets: ITEMS = three items at 990; one free slot = 990 + 990 + 891; balls = 990 + 594; KEY ITEMS = three key items at 990.

### Ten slowest playtests (386 playtests, 577 s with 4 jobs)
first-ink-chapter-in-order 144 s · rc-t-3-mossdeep 63 s · rc-u-3-mossdeep 61 s · rc-u-5-victory-road 56 s · rc-u-4-sootopolis 54 s · space-center-steven-full 39 s · victory-road-wally-masher-loses 33 s · space-center-steven-guts 32 s · wallace-gym8-full 31 s · rc-t-1-fortree 29 s. Together 540 s of 2293 s added up over all jobs.
None trimmed this cycle.

## The thud, measured
<!-- artifact: scripts/audio/mgba-record.c -->
`scripts/audio/mgba-record.c` is mgba-driver plus a WAV writer (build line in its header; it must set `coreOpts.volume`, which the driver leaves at 0 = silence). Each sound was recorded twice, the second time on a ROM copy with that song's VOL bytes at 0; the two were subtracted, so music and cries cancel out. In game, with the engine's reverb, first hit only:

| | SE_LITTLE_THUD | SE_WALL_HIT | Difference |
|---|---|---|---|
| Strongest frequency | 160 Hz | 79 Hz | 12.2 semitones (limit 3) |
| Peak to -20 dB | 183 ms | 415 ms | -56% (limit 30%) |
| Energy above 1 kHz | 6.0% | 5.7% | 0.3 points (limit 10) |
| Loudest point after the start | 53 ms (swells) | 0 ms (hits at once) | |

**Not too close**: two of the three limits are clearly passed, so se_little_thud.s is unchanged. The equal high-frequency share means neither sounds brighter. This says they differ, not that the thud sounds like a small body: that still needs a listener, ideally on small speakers, which play 79 Hz poorly.

## Playtests (15 new)
cozmo-quest-confession, cozmo-quest-bag-full, cozmo-meteorite-during-quest, -after-quest, -declined; birch-migration-quest-gifts, birch-master-ball-pocket-full, birch-migration-stage1-bag-full, birch-reckoning-bag-full; weather-institute-leftovers-bag-full, meteor-falls-epicenter-bag-full, shoal-cave-ex-aqua-bag-full, sky-pillar-kaelen-bag-full, desert-underpass-fossil-bag-full, mossdeep-signal-one-slot. Not played: tracker stages 2 and 3, and the Mirage Tower fossils (same script lines, covered by the lint).
