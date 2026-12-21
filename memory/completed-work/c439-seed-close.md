# C439: seed-tooling close (uniqueFiles dedupe + league-a-steven vs WALLY) and the v3.21 spec

## Pre-registered reading (written before league-a-steven was run)
- "Harder" = more player faints. Ties are broken by more turns. A LOSS beats any WIN.
- WALLY baseline (rc-u-5, seed 1, reader policy) = WIN, 2 faints, 10 turns.
- Steven harder than or equal to WALLY: the shape holds, nothing changes.
- Steven easier: no tuning this cycle; add strategy-notes roadmap row 441 "Raise Steven's Changed-Three team, one dial, chosen from league-a-steven report.json faintCauses (C389/C411), never lower WALLY."
- The verdict is exactly one of: "The Champion's room is harder than the road to it." / "The road is harder than the room: Steven is raised in C441."

## Result (seed 1, run after the reading above was written)
| Fight | outcome | player faints / foe faints | turns | faintCauses |
|---|---|---|---|---|
| WALLY, rc-u-5 reader | WIN | 2 / 6 | 10 | (C438: GLALIE/ICE BEAM, TENTACRUEL/SURF) |
| **Steven, league-a-steven** | **LOSS** | **4 / 4** | **17** | DONPHAN/ROCK SLIDE 1, SCEPTILE/IRON LEAF 1, SCEPTILE/EARTHQUAKE 1, SCEPTILE/LEAF BLADE 1 |
| WALLY masher (guard) | LOSS | 4 / 3 | 14 | |
| Wallace, rc-u-4 | WIN | 1 / 5 | 10 | |
Steven KOs in order: CRADILY t2, DONPHAN t4, SWAMPERT t7, BLAZIKEN t8; SCEPTILE_HOENN then swept the last three (IRON LEAF / EARTHQUAKE / LEAF BLADE), METAGROSS never came out. Same numbers as the lost C436 seed-1 row (L 4/4 17t).
Reading: a LOSS beats any WIN, so Steven is harder than WALLY. The shape holds, nothing tuned, no row 441.
**Verdict (strategy-notes I-invariant):** The Champion's room is harder than the road to it. (Steven LOSS, 4/4, 17 turns; WALLY WIN, 2/6, 10 turns.)

## Harness: uniqueFiles (src/emulator/)
- `playtest.ts`: exported `uniqueFiles(files)` keeps the first occurrence of each `path.resolve(file)`, in order. `loadPlaytestFiles` runs the expanded list through it.
- `run-playtests.ts` runSuite: with explicit inputs, `all = loadPlaytestFiles([...opts.inputs, PLAYTESTS_DIR])` (one deduped load) instead of `[...pool, ...loadPlaytestFiles([PLAYTESTS_DIR])]`. The input's own path string comes first, so it is the same `file` string as in `pool` and withSegmentProducers' `s.file === a.file` filter drops the folder copy.
- `playtest.test.ts`: uniqueFiles(["a/x.json","./a/x.json","a/y.json"]) → 2 in order (+ an absolute-path case); loadPlaytestFiles([dir, dir/one.json]) and ([dir/two.json, dir]) return each file once.
- No `--seed` flag (Producer decision; folded into tech-debt 436-439, "a seed written in the file wins").

## Planted failure (before / after)
Before (fix reverted with git checkout, ROM built):
```
npm run playtest -- pokeemerald/playtests/rc-u-5-victory-road.json
✗ rc-u-5-victory-road (0 frames, 0 ms) — step -1: segment "rc-u-sootopolis" missing: no producer playtest (segment "rc-u-victory-road" has two producer playtests: rc-u-5-victory-road, rc-u-5-victory-road)
0/1 passed.
```
Loader probe before: `all` 314 entries, rc-u-5 twice; `loadPlaytestFiles([PLAYTESTS_DIR, PLAYTESTS_DIR/rc-u-5…])` 2 copies. After: 313 entries, 1 copy; same command:
```
✓ rc-u-1-fortree ✓ rc-u-2-mt-pyre ✓ rc-u-3-mossdeep ✓ rc-u-4-sootopolis ✓ rc-u-5-victory-road
5/5 passed.
```

## league-a-steven.json
fromSegment rc-u-victory-road. expectPartyCount 4 → warp League 1F 9,10 → walkTo 3,4 **yFirst true** (x-first is blocked at 5,10) → A at the nurse → arrive league-nurse → expectPartyHp full ×4 → setFlag FLAG_ENTERED_ELITE_FOUR + the four FLAG_DEFEATED_ELITE_4_* → setVar VAR_ELITE_4_STATE 4 → warp HALL4 5,3 → walk up → wait 180 → arrive champion-steven → waitFor battle → waitForBattleText "What will" → expectBattle CRADILY 53 → screenshot → seedRng 1 → battleTurns (slot 1; moveFor GLALIE 2, NINETALES_HOENN 2, MAGNETON 3, DONPHAN 2, BLAZIKEN_HOENN 3; until "Magnificent" | "whited out", any, replace, maxTurns 60) → 6× press A → waitFor overworld 3600. No outcome asserted. The Champion party is sParty_StevenChampion (TRAINER_WALLACE slot, name STEVEN): CRADILY 53, DONPHAN 54, SCEPTILE_HOENN 55, SWAMPERT_HOENN 55, BLAZIKEN_HOENN 56, METAGROSS 57. A first version ended on `waitFor overworld` straight after battleTurns and timed out on the whiteout box (BattleMainCB2); the A presses fixed it.

## Verification
Full suite 314/314 (rc-u-4 WIN 10t 1/5, rc-u-5 WALLY WIN 10t 2/6, masher LOSS 14t 4/3, all seed 1, unchanged). `npx tsc --noEmit` 0, `npx vitest run` 619/619, check_playtest OK, make check_memory OK.

## Also found (Part C probe, not fixed: docs-only cycle)
30 cry_ids.h rows play the wrong cry (PINSIR_HOENN → Tauros). Detail and list: [v321-warm-grass.md](v321-warm-grass.md); C440 step 0; tech-debt 439 (check_cry_ids).

## Index row
- **Cycles**: 439 · **Files**: src/emulator/playtest.ts, src/emulator/run-playtests.ts, src/emulator/playtest.test.ts, pokeemerald/playtests/league-a-steven.json (new); memory: strategy-notes (I-invariant verdict, roadmap 439/440, v3.21 spec), completed-work/v321-warm-grass.md (new), tech-debt 437-438 + 439, failure-patterns (cry_ids pitfall).
