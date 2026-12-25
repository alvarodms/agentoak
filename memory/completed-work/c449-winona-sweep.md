# C449 seed sweep: Winona's sun fight (report only, no retune)

**Question:** `winona-sun-full-party` wins with 0 faints and PUPITAR at 2% HP, on one unseeded run. Is that win typical?

## 1. The bar, written before any counted seed

### Inputs, fixed
- **Fight:** TRAINER_WINONA_1 in permanent sun. TROPIUS 31, SKARMORY 29, SWELLOW 30, ALTARIA 33, 2 HYPER POTIONs (team table: [v38-above-the-storm.md](v38-above-the-storm.md)).
- **Party** (same as winona-sun-full-party, full HP, no bag, in this order):
  | Species | Lv | Ability slot | Moves 1-4 |
  |---|---|---|---|
  | HOUNDOOM | 31 | 1 | OVERHEAT, BITE, EMBER, ROAR |
  | PUPITAR | 33 | 1 | ROCK_SLIDE, THRASH, BITE, SCREECH |
  | MANECTRIC | 31 | 2 | SHOCK_WAVE, SPARK, QUICK_ATTACK, ROAR |
- **Reader** (`scripts/data/experiments/winona-sun-reader.json`): slot 1 every turn. One hard switch per foe send-out: HOUNDOOM for SKARMORY, PUPITAR for SWELLOW and ALTARIA. With slot 1 out of PP, the lowest slot that has some.
- **Masher** (`winona-sun-masher.json`): the same without any switch.
- Both send out the first healthy Pokémon in the menu after a faint and stop at Winona's defeat line or "whited out", at most 60 turns. One `seedRng`, set at the first prompt.
- Seeds: indexes 1-50 (`mixSeed`), both arms. Trial indexes 1000-1019 are not counted.

### Rules (copied from the plan as written)
- Counted seeds: indexes 1-50, both arms.
- Judged number: the reader arm's wins out of 50. **Fair:** 35 or more. **Too swingy:** 18-34. **Wall:** 17 or fewer.
- **Too close to call:** 31-38 or 14-21 wins. Then run the reader arm once more on indexes 51-150 and judge on all 150: Fair 105 or more, Wall 52 or fewer, otherwise Too swingy. No third batch.
- A broken run counts as not won and is listed separately with its cause. If more than 2 of the first 50 runs in an arm break, that arm has no verdict: report the fault instead.
- **Does switching pay?** Yes if the reader wins at least 10 more of the 50 than the masher. Both arms lead with OVERHEAT in the sun, so this measures the switching, not whether a player understood the sun.
- **Is PUPITAR at 2% typical?** Report closeWins as k of wins. No pass mark.
- Limits: three Pokémon, no bag, fixed policy. This is not a player's win rate, and a middling result does not prove the fight is unfair.
- No retune this cycle, whatever the result.

### Trial (indexes 1000-1019, not counted)
- 0 broken runs in 40; no harness, script or policy change followed. Reader 14/20, masher 18/20.
- **Hand check:** reader index 1017 (seed 3163503295), battleLog read line by line: 12 "What will" prompts, PUPITAR / HOUNDOOM / MANECTRIC fainted, TROPIUS / SKARMORY / SWELLOW fainted, whited out, HP 0/0/0. Its sweep.json row says the same: loss, 12 turns, 3 faints, 3 foe faints, 0/0/0.

## 2. Results (measured, indexes 1-50, 100 runs, no broken run)

| | reader | masher |
|---|---|---|
| **wins** | **45/50** | 46/50 |
| not won, seeds | 1 20 34 35 50 | 14 25 28 47 |
| player faints, mean (min-max) | 0.6 (0-3) | 1.2 (1-3) |
| faints in wins | 0 ×29, 1 ×15, 2 ×1 | 1 ×46 |
| turns, mean (min-max) | 7.6 (5-15) | 8.3 (6-14) |
| closeWins | 4 of 45 (seeds 9, 41, 47, 49) | 0 of 46 |
| broken runs | 0 | 0 |

**Verdicts by the rules above**
- **FAIR:** 45 of 50 (35 or more), outside the too-close band, so no follow-up batch was run.
- **Does switching pay? No:** the reader won 1 fewer than the masher; the rule asks for 10 more. It did lose fewer Pokémon (0.6 against 1.2).
- **Is PUPITAR at 2% typical? No:** 4 of 45 wins were that close, all four with PUPITAR at 1% or 4%. In the 29 wins where it was still standing, its median was 24%.

**Seen in the logs (description, not part of the bar)**
- Every loss in both arms was to ALTARIA, with the other three foes down.
- In all 5 reader losses PUPITAR had fainted; so had it in 16 of the 45 wins. The masher's HOUNDOOM took SWELLOW's hits instead.
- The uncounted trial gave the reader 14/20, so 20 seeds are too few to judge an arm.
- `skipEmpty` acted in 1 reader run and 14 masher runs; without it those would have ended as broken runs.

**Not changed:** Winona's team, levels, items, AI and winona-sun-full-party.json. No open question for a later retune.

## 3. Reflection (C449)
- **What "Fair" covers:** this one party. HOUNDOOM's OVERHEAT is boosted by Winona's own sun and PUPITAR resists her STAB, so pressing slot 1 already wins 46 of 50. The sweep says the fight is not a wall for a well-matched team; it does not test v3.8's idea that the sun is a puzzle solved mid-battle. A badly matched arm (Water lead) would (tech-debt 448-449).
- **Method:** the trial's 14/20 against the counted 45/50 for the same policy shows why trial seeds must stay uncounted and the bar must come first.
