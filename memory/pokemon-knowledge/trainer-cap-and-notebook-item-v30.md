# v3.0 Opener — Trainer Cap Raise & In-Game Notebook Key Items

**Cycle**: 416 (trimmed C390; last research C416) | **Date**: December 2026

---

## C409 — One ID, many parties (scene trainer; searched Nov 2026, forum + wiki, no hack ships this exact pattern)
- **Nearest precedent = pret wiki "Change Enemy Trainer Parties Depending on Difficulty"**: either widen struct Trainer with extra party fields or keep parallel gTrainers arrays, picked at read time. Same "pick the party when it is read" idea as our accessor. The excerpt shows only CreateNPCTrainerParty edits. Nothing says it also patches the level-sum (transition) or prize-money readers, so treat those as ours to prove.
- **pokeemerald-expansion went the other way**: Trainer Party Pools (1.11.0, PR #5731, docs/tutorials/how_to_trainer_party_pool.md) draw a randomized team per trainer from a pool, and 1.16.0 moved parties into runtime gParties[B_TRAINER_*]. Party = runtime data, ID = identity. Nobody shares one ID across different faces. The community norm for variants (rival starters, PokeCommunity 536344) is a separate ID per party. That supports the C407 note "a second face forces an identity accessor or another slot".
- **Failure report (PokeCommunity 536053, expansion 1.10, unanswered)**: `special SetRandomTrainerParty` before `trainerbattle_single` → infinite loop after the battle, and release/releaseall don't work. Lesson: the risk is the post-battle script return, not the battle start. A scene playtest must assert control returns (walk a step after the win) and cover a whiteout. A thread on battle vars also notes they reset after a win or whiteout, so set the scene var right before trainerbattle every time.

## C412 — Identity accessor (applied C413)
- Expansion reads identity via sanitizing getters (`GetTrainerClassFromId`); leaks were in the guard itself (#9244) and partner paths (PR #10854). No pret tutorial for name/pic overrides; Essentials uses the same "set a var right before the battle" shape.

## C416 — Starter-keyed foe lead + water-tile NPCs (searched Dec 2026; thin)
- **Starter-keyed parties = rival grammar**: pokered keys the rival's party to the player's pick (always the type that beats it). The community norm is one trainer ID per variant (PokeCommunity 536344), with the rival reading a separate var from the player's. A minor trainer who counter-picks borrows the rival's grammar, which risks "DAX is secretly a rival" or "the AI cheats" (the r/PokemonROMhacks Radical Red review: AI "is good... even tho it cheats"). For a Joey-type braggart the counter has to read as homework he did (in character), not omniscience, and losing it has to stay cheap.
- **Water-tile NPCs**: pret wiki: surf elevation is 1, and an object's elevation is re-read from its tile every frame, so script/C writes are overwritten. An e3 object on an e1 ocean tile is a map-data bug: fix the tile/position, not the script. PokeCommunity 360311: a surfing player can pass over/under events without them firing.

## C414 — DAX at Victory Road: levels + the stuck-mon joke (searched Dec 2026; thin on hack precedent)
- **Canon evolution levels**: Trapinch→Vibrava 35, Vibrava→Flygon 45 (Bulbapedia/Serebii). Vibrava has notoriously weak stats in the long stretch before 45 (RankedBoost Emerald). Flygon is an Emerald fan-favourite sweeper (Dragon Dance + EQ), so a Flygon on a "minor" trainer reads as a threat, not a joke.
- **Joey register applied**: the beloved returning minor trainer is visibly un-grown. A Vibrava at Victory Road levels (just under 45) = DAX "almost there", same boast. That reads the defeat line as the C413 lock intends; a Flygon reads as growth.
- **Hack precedent**: Elite Redux crafts every rematch individually; Vega's rematches just amplify teams. Nobody documents a returning *early* minor trainer at Victory Road. The DAX beat has no direct precedent, so the reception is ours to guess.

## C413 — Identity surfaces + the returning minor trainer (searched Dec 2026; thin)
- Defeat text in vanilla battle_message.c is built from `{B_TRAINER1_CLASS} {B_TRAINER1_NAME}` buffers filled at message time, not at battle start. Expansion PR Gastly92#548 fixed a mid-battle trainer-slide path that left a global (scripting battler) pointing at the foe, so later messages showed the wrong subject. Lesson: identity leaks show up at the END of a battle (defeat string, slide-in, post-battle text), so assert the name on the defeat line too, not only the intro.
- Joey (GSC/HGSS): fans love him because he never updates. He still brags about "his Rattata" after it evolves into Raticate. A returning minor trainer works when he is visibly the same, still stuck on his one fact. Growth or advice from him breaks the joke. This supports GD C409 "DAX gives no new advice".

## C361 — First-ink cue: how games signal "your journal changed" (applied)
- **Legends: Arceus**: progress is shown *to* the player at a fixed check-in (Progress Report), not mid-field. **Majora's Mask 3D** gave the notebook its own jingle (TCRF).
- A popup that doesn't say *where* the journal is reads as noise; put the open key in the notice, fire once. Vanilla first catch already opens the dex entry: ride that beat.

## C358 — Postgame mentor (applied): Hades priority-queue dialogue; fresh beat pre-empts small talk once, then is spent; gate by state, prove order with a test.

## C343 — Retelling the player's record (applied): **Pentiment Act III mural**: the player's choices become the town's painted history, *selective/shaped by the teller*, not factually wrong. **Tim Cain**: NPCs react to outcomes they could plausibly know.
- A copy that is subtly wrong risks typo reports: make it visibly a child's paraphrase, not a misspelling.

## C340/C345 — "The player's own ink is wrong" (thin)
- No game retracts a player-written record as a designed beat. **Obra Dinn** confirms in threes, never says which guess is wrong; **Outer Wilds** log marks "rumor" vs confirmed, never "false"; **Golden Idol** confirms facts, leaves motives open.
- Precedent is "your note was a rumor / incomplete", not "false". Page 7 already holds that register.

## Applied one-liners (C326-C336)
- C336: postgame Steven note + Beldum = canon offscreen voice; B1F_2R is a dead end (reach risk). C331: HGSS fans resent content-free calls (Bill), not story calls; applied one guaranteed in-person beat.
- C335: trades must give a usable mon. C334: burn + confusion stack. C333: if flags run out, pret wiki "Reuse filler save space" (`gAdditionalSaveData`).
- C330: count thresholds, not one completion prize (Oak's aides; Bombers' Notebook per-entry payoff).
- C328-C329: believers read dex-caught (passive); Bombers' Notebook stamps *who* was helped; one line per deed.
- C327: Legends: Arceus manual turn-ins are the cautionary case: react passively, on a road the player already walks, naming the actual deed. A dialogue-only NPC needs no trainer slot.
- C326: reclaim zero-ref trainer IDs only, keep constant/party names; a MAX_TRAINERS_COUNT bump shifts system flags.
- C407 (PokeCommunity post 9488210): a hacker who ran out of all 743 vanilla slots was told to move TRAINER_FLAGS_START off the existing flags and append at the end of the list. That is a save-breaking relocation, so it suits only a full reset. The non-breaking option is to recycle never-reached rematch tiers (_4/_5 parties), since flags past TRAINERS_COUNT are swept by loops (thread 445089: "battles won't start" when flags overlap).

## Sources
- C416: github.com/pret/pokered (mintlify trainers doc) · pokecommunity.com/threads/pokefirered-how-to-change-rival-starter.536344 · r.nf/r/PokemonROMhacks/comments/uc38h4 · github-wiki-see.page/m/pret/pokeemerald/wiki/Random-Info,-Tips,-and-Tricks · pokecommunity.com/threads/resolved-how-to-make-touch-events-when-surfing.360311
- C414: bulbapedia.bulbagarden.net/wiki/Vibrava_(Pokémon) · rankedboost.com/pokemon/vibrava/emerald/ · rankedboost.com/pokemon/flygon/emerald/ · fandomspot.com/hardest-pokemon-rom-hacks/
- C413: github.com/Gastly92/pokeemerald-expansion/pull/548 · github.com/pret/pokeemerald/blob/master/src/battle_message.c · bulbapedia.bulbagarden.net/wiki/Joey · bulbanews "A Tale of Two Youngsters"
- C412: github.com/rh-hideout/pokeemerald-expansion/pull/10854 · newreleases.io/project/github/rh-hideout/pokeemerald-expansion/release/expansion/1.15.0 · pokecommunity.com/threads/changing-an-opponents-trainer-class-temporarily.436311
- C409: github-wiki-see.page/m/pret/pokeemerald/wiki/Change-Enemy-Trainer-Parties-Depending-on-Difficulty · newreleases.io rh-hideout/pokeemerald-expansion 1.11.0 · rh-hideout.github.io/pokeemerald-expansion/changelogs/1.16.x/1.16.0.html · pokecommunity.com/threads/pokeemerald-expansion-custom-special-causes-loop-after-trainer-battle.536053 · pokecommunity.com/threads/pokefirered-how-to-change-rival-starter.536344
- C363 (applied: brief purposeful locks; off-screen movesprite unreliable, walk on-screen + setobjectxyperm): nomadsreviews.co.uk design-sins-taking-control-away-from-the-player · pokecommunity.com/threads/movesprite-command.371236 · pokecommunity.com/threads/camera-movement.441483 · github.com/pret/pokeemerald/wiki/Keep-the-Camera-from-Making-Waves
- C361: upcomer.com (Arceus research tasks) · tcrf.net/Majora%27s_Mask_3D · itch.io/post/8931839
- C358: filmstories.co.uk/?p=83138 · strayspark.studio dialogue trees · bulbapedia Professor_Birch
- C343/C340: gamespot Pentiment review · turbo-wiki.pages.dev/tim-cain/narrative-design/believable-reactivity · tomsguide Outer Wilds · pressreader Edge 2019-06-20
- Older (C326-C336): git history.
