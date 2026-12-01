# Wallace Gym 8 measured (C411, no ROM change)

First playtests of Wallace's Gym 8 fight (TRAINER_JUAN_1 = WALLACE, sParty_WallaceGym1: RELICANTH 41 / WHISCASH 42 / ARCANINE_HOENN 43 / GYARADOS 43 / MILOTIC 46, 2 HYPER POTIONs). Parties are the C411 Gameplay Designer's, used verbatim. Slot-1 spam policy, `moveFor {"SPECIES_WHISCASH": 2}`, no items, no bag, player IVs random per boot (`USE_RANDOM_IVS`, src/playtest.c).

## Pass criteria (written C411 BEFORE any run)

- **W1**: `wallace-gym8-full` WINS with ≤2 player faints.
- **W2**: `wallace-gym8-worn` (every member at 50% HP) LOSES (report-only; no assertion in the file).
- **W3**: `wallace-gym8-coverage` WINS with ≤1 player faint.
- **W4**: in the full run, in this order: Juan's cameo "Show him your elegance" → battle → "RAIN BADGE" → re-talk Wallace → "Show him what you've seen." → re-talk Juan → "took back the".

Designer predictions (C411, before the run): full LOSS 6 faints (W1 FAIL, GYARADOS the decider); worn LOSS 6 faints (W2 holds); coverage WIN 2 faints (W3 fails narrowly, MILOTIC the decider).

## Measured (C411)

Runs are deterministic per ROM: a rerun gave identical frame counts (full 31886, worn 24066, coverage 24966).

| Run | Outcome | Player faints | Foe KOs (order, turn) | Turns | faintCauses |
|---|---|---|---|---|---|
| full | **loss** | 6 | RELICANTH t12, WHISCASH t16, MILOTIC t20 | 23 | RELICANTH/ROCK SLIDE 1, RELICANTH/EARTHQUAKE 1, WHISCASH/ICE BEAM 1, MILOTIC/SURF 1, MILOTIC/ICE BEAM 1, ARCANINE/EXTREMESPEED 1 |
| worn | **loss** | 6 | RELICANTH t11, WHISCASH t14 | 17 | RELICANTH/ROCK SLIDE 1, RELICANTH/WATERFALL 1, WHISCASH/SURF 1, MILOTIC/MIRROR COAT 1, MILOTIC/SURF 2 |
| coverage | **loss** | 6 | RELICANTH t1, MILOTIC t3, GYARADOS t4, WHISCASH t7 | 15 | MILOTIC/MIRROR COAT 1, WHISCASH/EARTHQUAKE 1, ARCANINE/FLAMETHROWER 1, ARCANINE/SURF 2, ARCANINE/EXTREMESPEED 1 |

Player faint order:
- **full:** SHELGON, LINOONE, WHISCASH, LUDICOLO, SWELLOW, HARIYAMA. Wallace used a HYPER POTION on RELICANTH, which took 12 turns to fall.
- **coverage:** LUDICOLO (MIRROR COAT), MANECTRIC, CACTURNE, SHELGON, LINOONE, HARIYAMA. ARCANINE_HOENN was never KO'd and took the last 4.

## Verdict (C411)

- **W1 FAIL.** Full lost 6-3. RELICANTH and MILOTIC tie for the most faints, 2 each. GYARADOS, the designer's predicted decider, caused none.
- **W2 HOLDS.** Worn lost 6-2, as predicted.
- **W3 FAIL**, and not narrowly: the prediction was a 2-faint win. Coverage lost 6-4.
  - ARCANINE_HOENN (Water/Fire, INTIMIDATE) caused 4 of the 6 faints.
  - Once LUDICOLO and MANECTRIC were down, nothing left on the slot-1 line hit it super-effectively.
- **W4 PARTIAL.**
  - Guarded in wallace-gym8-full: the cameo "Show him your elegance" → battle start.
  - Not reached, because there was no win: the post-win half (RAIN BADGE → "Show him what you've seen." → "took back the"). It is unmeasured, not failed. Add those steps back once a run wins.
- **What was changed.** Both win assertions were omitted, so the full and coverage files are report-only. Nothing was tuned in C411. The decision belongs to roadmap row 414, together with the Space Center worn/guts loss.
- **What this measures.** The slot-1 policy is a floor: no switching, no items. A W1 FAIL means "the unprepared spam line loses". It does not mean "a thinking player can't win".

## Index row

C411: playtests/wallace-gym8-full.json, wallace-gym8-worn.json, wallace-gym8-coverage.json (new, all report-only). No ROM change.
