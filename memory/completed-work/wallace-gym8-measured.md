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

## C412 prepared yardstick (criteria written BEFORE any run)

Copied from the C412 Gameplay Designer before any build or run. File: `playtests/wallace-gym8-prepared.json`.

- **W5:** `wallace-gym8-prepared` WINS with ≤3 player faints.
- **W6:** `wallace-gym8-worn` still LOSES (report-only).
- **Party:** coverage party with one move change (HARIYAMA STRENGTH → EARTHQUAKE, TM26 Seafloor Cavern), in this order: LUDICOLO_HOENN 44 (TB/GIGA DRAIN/CHARGE/PROTECT), MANECTRIC 44 (TB/BITE/QUICK ATTACK/T-WAVE), HARIYAMA 43 (EQ/BRICK BREAK/VITAL THROW/FAKE OUT), CACTURNE 44 (NEEDLE ARM/GIGA DRAIN/FAINT ATTACK/PROTECT), LINOONE 44 (SLASH/FACADE/HEADBUTT/SHADOW BALL), SHELGON 46 (DRAGONBREATH/HEADBUTT/BITE/PROTECT). No items.
- **Policy:** `move 1`, `moveFor {"SPECIES_WHISCASH": 2}`, `switchFor {"SPECIES_WHISCASH": "SPECIES_CACTURNE"}`, until ["Bravo! Your", "whited out"], any, replace, maxTurns 60. No switch on ARCANINE_HOENN (a hard switch eats Flamethrower/Surf, then +6 ExtremeSpeed finishes) or on MILOTIC (every switch-in eats Ice Beam).
- **Expected harness line:** exactly one `[switchFor SPECIES_WHISCASH → SPECIES_CACTURNE (menu slot 4)]` at about T5.
- **Prediction (GD, C412, before any run):** WIN with 3 faints: LUDICOLO_HOENN/MIRROR COAT, CACTURNE/FLAMETHROWER, HARIYAMA/SURF. Foe KOs RELICANTH t1, MILOTIC t3, GYARADOS t4, WHISCASH ≈t6, ARCANINE_HOENN ≈t10; MANECTRIC survives and closes. Decider: the T5-T6 CACTURNE pivot (≈75% to survive EQ + Ice Beam). If CACTURNE falls there: LOSS with 5+ faints. W6: worn LOSES.
- **Conditional dial (only if W5 fails):** ARCANINE_HOENN L43 → 40 on TRAINER_JUAN_1 only (iv 240, MYSTIC_WATER, moves unchanged). Keep only if prepared meets W5 AND worn still loses. Otherwise revert and log "W5 FAIL after dial ARCANINE_HOENN L43→40, reverted; next candidate MYSTIC_WATER → ITEM_CHESTO_BERRY (GD)". The GD predicts the dial will NOT rescue W5 if the failure is the WHISCASH-pivot branch.

## C412 measured (no ROM change: gate (a))

| Run | Outcome | Faints | Foe KOs (turn) | Turns | faintCauses | Frames |
|---|---|---|---|---|---|---|
| prepared | **win** | 3 | RELICANTH t1, MILOTIC t3, GYARADOS t4, WHISCASH t6, ARCANINE t10 | 10 | MILOTIC/MIRROR COAT 1, ARCANINE/FLAMETHROWER 1, ARCANINE/SURF 1 | 25048 (battle end 20886) |
| worn | loss | 6 | RELICANTH, WHISCASH | 17 | unchanged from C411 | 24066 (= C411) |
| full / coverage | loss / loss | 6 / 6 | unchanged | 23 / 15 | unchanged | 31886 / 24966 (= C411) |

- **switchFor fired once**: `[switchFor SPECIES_WHISCASH → SPECIES_CACTURNE (menu slot 4)]` at t5, as predicted. CACTURNE took EQ ("not very effective") and Ice Beam, then Giga Drain KO'd WHISCASH. Crits on t1, t3 and t6 (the t6 crit wasn't needed: 4× Giga Drain OHKOs).
- **W5 PASS** (win, 3 ≤ 3). **W6 HOLDS** (worn loses). **W4 COMPLETE**: the post-win half runs in wallace-gym8-prepared: RAIN BADGE, TM03, FLAG_BADGE08_GET, "Show him what you've seen.", "took back the". Rerun twice: identical frames.
- **The GD prediction was exact**: 3 faints with the predicted causes and the predicted KO turns. That's the first exact Wallace prediction after the two C411 misses.
- **The dial was not applied.** ARCANINE_HOENN stays L43, and wallace_gym_1.json is untouched.
- **Reading**: Hours 12-14 difficulty is settled. The unprepared spam line loses (full, coverage), a worn party loses (worn, plus Space Center worn/guts, now ruled intended), and a prepared player wins with 3 to spare. Full and coverage stay report-only floors.

## Index row

C411: playtests/wallace-gym8-full.json, wallace-gym8-worn.json, wallace-gym8-coverage.json (new, all report-only). No ROM change.
C412: playtests/wallace-gym8-prepared.json (new, asserts win ≤3 faints + W4 post-win), src/emulator/playtest.ts switchFor + pickSwitch + shiftToPartyMenuSlot, playtests/README.md, space-center-steven-worn/guts.json (checks text only). No ROM change.
