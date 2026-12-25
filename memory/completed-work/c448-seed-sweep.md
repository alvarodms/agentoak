# C448 seed sweep: does the Route 112 grass keep the cry's promise?

**Question:** a player hears the cry, walks into the nearest grass and searches. Do they meet Pinsir_H while still curious?

## 1. Written before any counted run

### Scan of LAYOUT_ROUTE112 (map_scan.cjs + map_reach.cjs)
- **(a)** Route 112 has 3 separate tall-grass areas. The one holding 33,46 has 26 tiles: y43 x26-30 · y44 x25-33 · y45 x25-33 · y46 x31-33. The others: x32-37 y6-9 (14 tiles) and x26-32 y10-13 (19 tiles).
- **Boosted rectangle by the patch rule:** bounding box **x 25-33, y 43-46** (26 tiles ≤ 60, no grass of another area inside).
- **(b)** 33,46 / 33,45 / 33,44 / 32,44 / 32,45 / 32,46 are all General_TallGrass (0x00D, MB_TALL_GRASS, c0 e3). 34,46 is walkable plain grass (0x001, MB_NORMAL). The planned search loop stands.
- **(c) Road:** from 37,47 to the cable car door 28,27 a player CAN avoid that grass: 49 steps round by the sand path (rows 50-52), against 43 steps through it. Two catches: the only way round passes in front of Camper Larry (29,49, facing down, sight 3), and the two Magma grunts at 26-27,30 close the road for everyone until FLAG_HIDE_ROUTE_112_TEAM_MAGMA is set. Report only.

### Inputs, fixed
- Boot on Route 111 at 2,67 with badges 1-3. Party: one LINOONE Lv40, ability 1. No Repel, on foot, dex empty except in the "seen" arm.
- Walk left 5 to 37,47, let the cry finish, walk to 34,46, set the seed there, then hunt with the loop `left up up left down down right right` (closed, 7 of 8 tiles in the grass).
- Run from everything except Pinsir_H. Stop at Pinsir_H or after 8 encounters. No extra waits.
- "Elsewhere" arm: dex empty, booted on Route 112 at **25,12** (plain ground), loop `right right right down up left left left` over 26,12 27,12 28,12 28,13 (closed, 7 of 8 tiles in the grass of the x26-32 y10-13 area, the nearest outside the rectangle). Trainer SHAYLA (31,11, looks up/left, sight 3) sees only x28-30 on row 11 and 31,8-10; BRYANT (31,7, looks down/right) sees 31,8-10. Neither sees the loop. This arm has no cry and no walk-in.

### Seeds
Indexes 1-50, spread to u32 by `mixSeed`.
**Sizing rule:** time one run with index 1000, which is not counted. If four 50-seed sweeps would take over 20 minutes in total, use indexes 1-30 for every arm. Decided once, before index 1 is run, never changed.

### Expected by arithmetic
| | met within 5 | met within 8 | median encounter |
|---|---|---|---|
| today, 5% | 22.6% | 33.7% | 14 |
| with the dial, 24% | 74.6% | 88.9% | 3 |

- **Decision to ship a dial:** made by arithmetic. Fewer than half of searchers meet it within 5 encounters. (5 is the Creative Visionary's guess at when a curious player gives up; it is a guess.)
- **Agreement bands, met within 8:** at 5%, 8-26 of 50 (3-17 of 30). With the dial, 38-50 of 50 (22-30 of 30). A result outside its band means suspect the harness first, not the game.
- **Pass bar for the dial:** with the dial, at least 25 of 50 (15 of 30) meet Pinsir_H within 5 encounters. A broken run counts as not met.
- **If the bar fails with no harness fault found:** revert the C change and record the miss. Do not try a second number.

### Sizing decision (before index 1 was run)
Index 1000 took 5.1 s (10,752 frames); four 50-seed sweeps on 4 cores come to about 5 minutes. **Indexes 1-50 for every arm.**
Tool proof on the unchanged ROM (indexes 1000-1002, not counted): two runs of each index gave identical `hunts` records (once in 4 workers, once with `--jobs 1`), and the three indexes gave three different records. `route112-warm-grass-cry` (pinned, not opted in) with `--seeds 1-3` ran once and reported its own seed 1. `victory-road-wally-masher-loses` starts from a carried save, so `--seeds` refuses it by design.

## 2. Results (measured, seed indexes 1-50, no broken run in any arm)

| | before (5%) | **after (dial)** | seen (dial, dex seen) | elsewhere (dial, other grass) |
|---|---|---|---|---|
| met within 5 | 9/50 | **33/50** | 12/50 | 13/50 |
| met within 8 | 15/50 | **41/50** | 18/50 | 18/50 |
| band, within 8 | 8-26 ✓ | 38-50 ✓ | 8-26 ✓ | 8-26 ✓ |
| met within 1..8 | 2 3 5 7 9 13 13 15 | 9 14 19 28 33 38 41 41 | 2 3 6 8 12 15 15 18 | 2 6 8 10 13 15 18 18 |
| median encounter | beyond 8 | **4** | beyond 8 | beyond 8 |
| share of all encounters | 15/348 (4.3%) | 41/218 (18.8%) | 18/339 (5.3%) | 18/328 (5.5%) |
| mean steps per encounter | 8.6 | 8.8 | 8.6 | 10.9 |
| time to first meeting, median / longest | 100 s / 159 s | 76 s / 154 s | 94 s / 166 s | 87 s / 155 s |
| most common first species | Numel 14, Geodude 13, Slugma 8 | Numel 14, Geodude 11, **Pinsir_H 9** | Numel 14, Geodude 13, Slugma 8 | Geodude 11, Slugma 9, Numel 7 |

Times are game frames / 60 from the start of the search, over the runs that met it (harness walking, battles run from).

Seeds that never met it in 8:
- before: 1 5 6 8 9 11 12 13 14 15 16 18 20 22 23 25 26 29 30 32 33 34 35 38 39 40 41 42 43 45 46 47 48 49 50
- after: **4 14 24 30 33 37 43 47 49**
- seen: 1 5 6 8 9 11 12 13 14 15 16 18 19 20 22 26 29 30 32 33 35 38 39 41 42 43 45 46 47 48 49 50
- elsewhere: 2 3 5 7 8 9 10 11 14 15 16 19 21 22 23 24 26 28 29 30 31 32 33 34 35 37 39 40 42 43 47 50

**Verdict: PASS. The dial ships: 33 of 50 searchers met Pinsir_H within 5 encounters (bar 25), against 9 of 50 before.**

- **Measured:** the table above, that the boost ends once Pinsir_H is seen, and that it does not reach the next grass area.
- **Calculated, not measured:** the 24% rate, the median of 14 at 5%, and the decision to ship. The 18.8% share in the judged run was a low draw, see section 4.
- **Not measured:** whether a real player gives up after 5. That 5 is a guess.

## 3. As built
- `pokeemerald/src/wild_encounter.c`: `DoesWarmGrassAnswer()` (map, rectangle x 25-33 y 43-46, Pinsir_H unseen, then `Random() % 100 < WARM_GRASS_CHANCE` 20), called in `TryGenerateWildMon` WILD_AREA_LAND right after the normal slot roll; it swaps in the table's own Pinsir_H slot, so levels (21-22) and Repel are unchanged. No flag, var, sound or text. One dial, spent: do not tune it again without a new question.
- `src/emulator/`: sweep.ts + sweep.test.ts (new), playtest.ts (`sweep`, `wildHunt`, `expectHunt`, seedOverride), workers.ts, run-playtests.ts (`--seeds`, `runSweep`). HP logging outside partner battles was cut and is not built.
- One departure from the plan: an `expect…` step that fails BEFORE the seed is set counts as a broken run, not a missed check, since no seed can have caused it.
- `pokeemerald/scripts/data/experiments/`: route112-searcher, -seen, -elsewhere (new).
- Playtests (new): route112-warm-grass-answers and route112-warm-grass-quiet-once-seen, both pinned to index 1 (1684164658), the lowest index that fits the rule. On that seed the old ROM never met it in 8, the boosted one meets it first, and the seen arm never does, so each guard fails if its half of the rule breaks.
- `playtests/README.md`, `scripts/beats.json` (v3.21 row).

## 4. Rate check on fresh seeds (reflection; the dial and the verdict are unchanged)
Seeds 51-150: 95/314 encounters (30.3%), above the 19.7-28.3% range set beforehand. One last run, seeds 151-250, with the final range (pooled share 21.1-26.9%) also set beforehand: 92/355 (25.9%).
**Pooled, 250 seeds: 228/887 = 25.7%, close to the calculated 24%.** Met within 5: 196/250 (78%). Never in 8: 22/250 (9%). The boost is not weaker than planned; 50 seeds alone can miss a rate by several points either way.
