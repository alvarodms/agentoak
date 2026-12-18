# C435: Tone patches 1-3 from the C434 list — DONE (box-count half of C1/C2 MISSED)

Text-only trims of the Tate & Liza badge ceremony and the Mt. Pyre theft, the WALLY ruling plus its guard playtest, and an rc-u-4 Wallace fix (the trims shifted the carried RNG). Measured from report.json `arrivals[]` on the built ROM, before and after.

## Files
- `pokeemerald/data/maps/MossdeepCity_Gym/scripts.inc` <!-- artifact: grep:LIZA: It lets you use DIVE.@data/maps/MossdeepCity_Gym/scripts.inc; grep:LIZA: …made for PSYCHIC POKéMON!$@data/maps/MossdeepCity_Gym/scripts.inc -->: `MossdeepCity_Gym_Text_ExplainMindBadgeTakeThis` (3 pages → 1) and `_ExplainCalmMind` (4 pages → 1; shared with GiveCalmMind2, the bag-full retry). The first-choice line "…made for PSYCHIC POKéMON!" passed check_text_width, so the fallback wasn't needed. ReceivedMindBadge, TateAndLizaDefeat, RegisteredTateAndLiza, PostBattle and the rematch text were not touched. No script line was touched.
- `pokeemerald/data/maps/MtPyre_Summit/scripts.inc` <!-- artifact: grep:ARCHIE: MAXIE got here first,@data/maps/MtPyre_Summit/scripts.inc; grep:in their haste. Take it, please.$@data/maps/MtPyre_Summit/scripts.inc -->: `MtPyre_Summit_Text_ArchieWeGotTheOrbLetsGo` (4 pages → 2) and `_BothOrbsTakenMagmaLeftThis` (8 pages → 3). Lantern (I3) untouched.
- Playtests: rc-u-3-mossdeep and rc-t-3-mossdeep gain `expectFlag FLAG_RECEIVED_TM_CALM_MIND` after tate-liza-after; rc-u-2-mt-pyre gains `expectFlag FLAG_RECEIVED_RED_OR_BLUE_ORB` after pyre-after-theft (C3). There is no bag-item step (only `expectBallCount`), so the flags stand in for the item. New `playtests/victory-road-wally-masher-loses.json` <!-- artifact: playtests/victory-road-wally-masher-loses.json; grep:"outcome": "loss"@playtests/victory-road-wally-masher-loses.json -->. rc-u-4-sootopolis Wallace now uses `switchFor GYARADOS → MANECTRIC` <!-- artifact: grep:"SPECIES_GYARADOS": "SPECIES_MANECTRIC"@playtests/rc-u-4-sootopolis.json -->. rc-u-1/rc-t-1 gain `expectBattleWeather sun` at Winona (check_battle_weather W5 had been failing since C434) <!-- artifact: grep:expectBattleWeather@playtests/rc-u-1-fortree.json; grep:expectBattleWeather@playtests/rc-t-1-fortree.json -->.

## Before / after (identical on rc-u-3 and rc-t-3)
| Arrival | boxes | pages | framesToControl | firstBoxFrame |
|---|---|---|---|---|
| tate-liza-after, before (C434 = C435 baseline) | 6 | 11 | 2536 | 378 |
| tate-liza-after, after | 6 | 6 | **1816** (−720) | 378 |
| pyre-after-theft, before | 4 | 15 | 2642 | 60 |
| pyre-after-theft, after | 4 | 7 | **1298** (−1344) | 60 |

"boxes" in the harness = one per msgbox/message (pages joined by `\n\n` inside boxTexts), so a text-only trim can't lower it. "pages" was counted from boxTexts here.

## C1-C5
- C1 ceremony: framesToControl 1816 ≤ 2000 PASS; boxes 6 → 6 **MISS** (pages 11 → 6). Lowering the box count needs a script edit (e.g. folding ExplainMindBadgeTakeThis into ReceivedMindBadge, or dropping the "put away" box), which the plan ruled out. Not re-cut this cycle.
- C2 theft: 1298 ≤ 1900 PASS; boxes 4 → 4 **MISS** (pages 15 → 7); firstBoxFrame 60 → 60.
- C3: FLAG_BADGE07_GET, FLAG_RECEIVED_TM_CALM_MIND (rc-u-3, rc-t-3) and FLAG_RECEIVED_RED_OR_BLUE_ORB (rc-u-2) asserted and PASS.
- C4: rc-u-1..5, rc-t-1, rc-t-3, mt-pyre-lantern-* ×3, tate-liza-y7-* ×3 (all still LOSS, as guarded) and the Wally guard all PASS, walkWaits 0. `make -k check_all` passes; vitest 612/612.
- C5: masher LOSES (16t, 4 faints to 3; foe KOs ALTARIA t1, GLALIE t3, MAGNETON t15; faintCauses GLALIE/ICE BEAM 1, MAGNETON/THUNDERBOLT 2, NINETALES/ENERGY BALL 1). C434 measured 17t, 4 to 3. rc-u-5 still WINS (12t, 2 faints).

## Old → new text
- Badge explain: "The MIND BADGE enhances the SP. ATK and SP. DEF… / It also lets you use the HM move DIVE outside of battle. / You should also take this, too." → "LIZA: It lets you use DIVE. / TATE: And take this, too."
- CALM MIND: the 3-page TATE/LIZA call-and-response + "… … …" page → "TATE: TM04 is CALM MIND… / LIZA: …made for PSYCHIC POKéMON!" (the twins still finish each other's lines).
- Archie: "TEAM MAGMA's MAXIE got ahead of us… / The RED ORB preserved at MT. PYRE… I, ARCHIE, now have it… / Fufufu… ultimate objective… / Okay, TEAM! We're pulling out!" → "MAXIE got here first, but the RED ORB is mine now. / Fufufu… Okay, TEAM! We're pulling out!"
- Old lady: 8 pages → "Oh, no… Both ORBS have been taken… / The BLUE ORB and RED ORB must never be separated. They belong together. / TEAM MAGMA left this behind in their haste. Take it, please." The playtest anchors "We're pulling out!", "The BLUE ORB and RED ORB must never" and "MAGMA EMBLEM" are kept.

## WALLY ruling (C435)
INTENDED peak of Hours 6-15 (the v2.4 rival climax). Recorded under strategy-notes "Intent invariants". The guard reproduces on the C435 ROM.

## Finding: the rc chain is RNG-coupled (a text edit flipped Wallace)
Fewer text frames upstream shift the RNG state carried in the segment saves. After the trims, rc-u-4's slot-1 Wallace fight went from a 9t 0-faint WIN (C434) to an 18t 4-faint LOSS: METAGROSS's METEOR MASH missed GYARADOS 4 turns running while it used DRAGON DANCE ×3, then it swept (GYARADOS/WATERFALL 2, /EARTHQUAKE 1, MILOTIC/ICE BEAM 1). Fixed on the test side: switchFor GYARADOS → MANECTRIC, as a player would; after the fix it wins 9t, 1 faint. So "Wallace 9t 0 faints" in the C434 chart was one RNG roll, not a reading. That matters for 436's Wallace-vs-Wally comparison: a slot-1 Wallace can also lose. The Wally masher guard rests on the same carried RNG, so an upstream edit could flip it without anyone touching Wally. If it starts failing, check the RNG first (see failure-patterns).
