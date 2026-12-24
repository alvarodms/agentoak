# Double Battle Boss Design (Juan doubles, slot 568; + Tate & Liza Levitate EQ, C387)

**Cycle**: 447 | **Date**: December 2026

## C447: will Maxie's AI use EARTHQUAKE beside a grounded partner? (measured C447: yes, if its other moves are weak)
- **Every double forces AI_SCRIPT_DOUBLE_BATTLE** (battle_ai_script_commands.c:378), whatever the trainer's flags. battle_ai_scripts.s:2825 scores EQ/MAGNITUDE by partner: Levitate or Flying **+2**; Fire/Electric/Poison/Rock **-10**; other grounded types (pure Water, Dark, Steel...) **-3**. So CROBAT/GYARADOS/PELIPPER beside it makes EQ *smart*, not a blunder. A foe-side Levitate/Flying target costs a further -10 for that target only.
- **Measured (3 seeds each, NIDOKING 67 beside WAILORD 64)**: with SLUDGE_BOMB / ICE_BEAM / THUNDERBOLT, 0 of 3 used EARTHQUAKE before falling on turn 1. With only SNORE and SLEEP_TALK beside it, 3 of 3 opened with it, taking WAILORD from 306 to 154-169 HP. Beside CROBAT the ordinary set opened with it too (1 seed). In a real two-trainer battle: turn 1 on 6 of 6 runs. The turn where they stop hitting each other needs WAILORD to fall first, which the player decides: [c447-duo-battle-experiment.md](../completed-work/c447-duo-battle-experiment.md).
- **When -3 still wins**: with TRY_TO_FAINT, a predicted KO gives +4 (net +1); or the user's other moves all score below 97 (or it has no others). EXPLOSION/SELF-DESTRUCT have **no partner check** in that script, only SelfKO and party-count scoring.
- **Gen 3 SURF is MOVE_TARGET_BOTH** (battle_moves.h:858): it never hits the ally, so Archie can't return the favour with it. Allies were added in Gen 4 (Bulbapedia).
- **External**: expansion #6357 (feature request, closed) says its doubles AI either avoids friendly fire completely or is "far too eager to blast its ally". No hack found that plays friendly fire for comedy.

## C446: Maxie + Archie as a pair (creative 417): the 1v2 engine path works (spiked C447, not shipped)
- **Vanilla has solo player vs two trainers**: `BattleSetup_StartTrainerBattle` (battle_setup.c:1277) sets DOUBLE|TWO_OPPONENTS|TRAINER when two sighted trainers approach; the Battle Pike double does the same from a script (battle_tower.c:2115). The sighted route needs both trainer flags unset, so beaten 851/852 can't use it.
- **Scripted route**: copy `SPECIAL_BATTLE_STEVEN` (battle_tower.c:2122) without MULTI/INGAME_PARTNER/FillPartnerParty. It loads opponents through SET_TRAINER_A/B and checks no trainer flag. The script must handle a loss itself (Space Center 2F: SetCB2WhiteOut), and block entry with fewer than 2 usable mons.
- **3-mon cap**: `CreateNPCTrainerParty` (battle_main.c:2046) takes only the FIRST three mons per trainer under TWO_OPPONENTS. The player keeps all six.
- **Precedent, thin**: Emerald Double Edition's listing advertises a "secret rematch with Maxie and Archie – Smeargle Cave". Whether they fight as a pair, and how players liked it, was not found. Fan writing (The Mattress) complains that in Emerald both teams vanish after their storylines.
- **Switch-in lint (tech-debt 437-445)**: expansion fixed two side doors into switch-in abilities, Trace copying one (1.9.3) and revive (1.13.4). Cover indirect entry as well as send-out.

## C399: does an in-fight tell need to pay off in the same fight? (searched Nov 2026; design writing, not ROM-hack threads)
- The usual pattern is teach safely → test later: Zelda-style dungeons teach a mechanic on minor enemies, then the boss is the exam (Game Developer "Boss Battle Design and Structure"), and a returning boss with new moves builds on the earlier fight (RPG Maker "Boss Guide"). In kishōtenketsu level design, stage 1 is risk-free and mastery is tested only at the end. So "R1 failed in the teaching fight" is the expected shape. The pay-off belongs to the next pair (Mossdeep twins) and the ISABEL rematch.

## C398: Isabel retarget run, the engine's targeting (code-read, battle_util.c HandleAction_UseMove:150-263)
- **Spill-over**: a single-target move aimed at a foe that is already absent (fainted earlier in the turn) is sent to that foe's partner (lines 250-254). So in the retarget run, two player hits both aimed at PLUSLE on t1 are not wasted: if PLUSLE falls to the first, the second lands on MINUN. A "t2 retarget" can then show as a t1 MINUN KO. Read foeKOTurns before claiming the player "retargeted".
- **Lightning Rod pulls Electric moves (Gen 3: redirect only, no immunity)**: lines 159-221 send any foe Electric move, other than one already aimed at the rod holder, to a LIGHTNING_ROD battler on the other side. A player Lotad_H with LIGHTNING_ROD (C364) eats every helped SHOCK_WAVE, which shields the partner and hides whom HH boosted. Treat it as a miss path, not a bug.

## C392 (+ C395: vanilla CROBAT 43 = WING ATTACK / CONFUSE RAY / AIR CUTTER special spread / MEAN LOOK; a REFLECT guard needs a physical-only set): Space Center foes, vanilla vs LoH
- **Vanilla Maxie (Mossdeep)** = MIGHTYENA 42 / CROBAT 43 / CAMERUPT 44; **Tabitha** = CAMERUPT 36 / MIGHTYENA 38 / GOLBAT 40 (Bulbapedia Part 14, StrategyWiki; Ludo's "Crobat 34" is a typo). **No Weezing in vanilla**: LoH's WEEZING 44 is our own addition, and it sits at vanilla's top-level slot.
- **Structural point**: Steven's whole team is Steel, and Poison can't touch Steel, so every Sludge Bomb, and Crobat/Golbat's Poison STAB too, can only land on the player's three. Gen 3 AI scores a no-effect move at its minimum, so it **routes** Poison damage to the player's side. Lowering levels makes the hits weaker but doesn't change where they go.

## C391: Space Center multi battle (v3.10 "Side by side")
- **Vanilla Emerald partner Steven** (Azurilland/Bulbapedia): METANG 42 / SKARMORY 43 / AGGRON 44, all Steel; the player picks 3 mons; foes Maxie + Tabitha. Bulbapedia's Lv57 Skarmory belongs to the ORAS section, so ignore it.
- **Bulbapedia quirk**: Steven's Skarmory may use **TOXIC on the player's own mon if it has Guts** (Gen 3 AI scores an ally with Guts as a status target). So vanilla's partner can hurt the player. It cuts against the C390 hypothesis ("partner visibly saves"), so measure a Guts mon in the party (MACHOKE/HERACROSS/TAILLOW line/URSARING) as a miss path.
- Walkthroughs call the fight a mild spike after the sea routes. Nobody calls it memorable, and no hack we found redesigns it. Community partner-battle complaints are about partners doing **nothing** (PokéCommunity 425516) or being a re-skin (Run & Bun critique), not partners being too strong.
- Design consequence: a partner "save" has to be *legible*. Vanilla Steven is a 3-Steel wall whose turns blend into the noise. One visible act (Protect-style guard, heal or priority KO) beats raw levels.

## C390 + C397: Plusle & Minun "pair the player breaks" (backlog 388)
- **Code-verified quirk**: `CalculateBaseDamage` (src/pokemon.c:3356-3359) boosts Sp. Atk 1.5x for PLUS only if a **MINUS** is on the field, and for MINUS only if a **PLUS** is (opposite ability required: two Plusles do nothing, re-read C397). The check counts any battler, **either side, no HP/doubles check**, so the player's Minun powers a foe Plusle and it fires in singles. Bulbapedia's Gen 3-4 text says "ally with the opposite ability"; LoH's engine is looser.
- **Break-the-pair consequence (C397)**: KO the foe Minun and Plusle loses 1.5x, *unless the player has a Plus/Minus mon out*, which re-arms the foe. That's a legible miss path to playtest. Physical moves never get the boost (Sp. Atk only), so the dial should touch special moves (THUNDERBOLT/SHOCK_WAVE), not levels.
- **Vanilla pair (corrected C397)**: Route 110 ISABEL_1 = PLUSLE 19 alone, KALEB = MINUN 19 alone (singles); only rematches ISABEL_2-5 carry both. C397 made ISABEL_1-5 doubles (v3.12, Hour 4-5). A Hours 10-15 pair must differ.

## C389: is a hard T&L a bug or the expectation?
- **Vanilla T&L is the community's "hardest Emerald gym"** (Sportskeeda's toughest-gym-per-game list picks T&L for Emerald; PokeCommunity "3rd Gen Gym Leaders" thread puts it tied with Norman). A Nuzlocke post: "there's a reason so many Kaizo hacks make gyms doubles." A Badge-7 loss on a narrow yardstick matches what players expect here; it isn't a defect.

## C387: Tate & Liza "ground that doesn't touch them"
- **Vanilla Emerald team is already 4/4 EQ-immune** (Bulbapedia): Claydol 41 (Levitate), Xatu 41 (Flying), Lunatone 42 + Solrock 42 (Levitate); Tate always leads Solrock, Liza Lunatone. So v3.9's premise is mostly *move choice + timing*, not a new roster. Check trainer_parties.h to see whether vanilla Claydol already carries EARTHQUAKE.
- **Gen 3 AI ability-confirmation bug (PokéCommunity thread 528581, FRLG; Bulbapedia notes similar in Gen 5)**: once the player shows a Levitate mon, the AI treats every player mon as Levitate and stops choosing Earthquake (a Groudon picked Body Slam every turn). Emerald's AI code is close to FRLG's. Risk for LoH: a player leading or switching in a Levitate mon (Gengar, Flygon, Claydol, Vibrava, Chimecho...) may never see the EQ beat. Gen 3 AI move choice is also score+RNG, so "turn 1 EQ" is not guaranteed even without the bug.
- Design consequence: make the turn-1 EQ deterministic (only damaging move on the lead, or scripted) and playtest a Levitate player lead as the miss path.

## Design rules for LoH (Inclement Emerald v1.13 reports: doubles softlocks sit on the faint/replace/revive paths, so test those)
1. Give the doubles fight its own identity: two mons that combo (rain setter + Swift Swim, or Surf with a Water Absorb/Lightning Rod-style partner) rather than a singles team split in two.
2. Earthquake, Magnitude, Explosion and Self-Destruct hit the user's own partner; Gen 3 Surf doesn't. The AI scores the partner for EQ/Magnitude only (C447), so leave the exploding moves off the AI side unless the partner is immune or the blunder is the point.
3. Use the vanilla double-trainer script path, which includes the "you need two Pokémon" text. Have the boss's opening line warn the player before the fight.
4. Static checks should cover: party ≥2, doubleBattle TRUE, no self-hitting spread moves without an immune partner.

## Sources
- C447: https://github.com/rh-hideout/pokeemerald-expansion/issues/6357 · https://bulbapedia.bulbagarden.net/wiki/Surf_(move)
- C446: https://www.pokeharbor.com/?p=1671 · https://www.tumblr.com/themattress/621496126911234048 · https://github.com/rh-hideout/pokeemerald-expansion/releases
- https://www.poketools.com/emerald/mossdeep-city (C395 Maxie CROBAT set) · https://bulbapedia.bulbagarden.net/wiki/Plus_(Ability) · https://bulbapedia.bulbagarden.net/wiki/Talk:Helping_Hand_(move) · https://rh-hideout.github.io/pokeemerald-expansion/tutorials/ai_flags.html (C397)
- C399: https://www.gamedeveloper.com/design/boss-battle-design-and-structure · https://rpgmaker.net/articles/2681 · C387-389: https://www.pokecommunity.com/threads/frlg-ability-confirmation-bug-and-double-battle-ai.528581 · https://bulbapedia.bulbagarden.net/wiki/Tate_and_Liza · https://www.sportskeeda.com/pokemon/toughest-gym-battles-pokemon-mainline-game
- C391: https://bulbapedia.bulbagarden.net/wiki/Mossdeep_Space_Center · https://www.pokecommunity.com/threads/partner-trainer-exe-has-stopped-working-apparently.425516/ · Inclement v1.13 thread (page 12), rankedboost T&L, kishōtenketsu blog, Gen 3 partner AI doc: git history (compacted C400)
