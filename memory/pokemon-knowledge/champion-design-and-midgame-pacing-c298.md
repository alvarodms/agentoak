# Champion Design & Mid-Game Encounter Pacing — ROM Hack Patterns

**Cycle**: 438 | **Date**: December 2026 (first written C298)

---

## C438: Which boxes to cut in a badge ceremony / hand-off
- **Players mash through leader talk, and the cost of mashing is losing the "where next" line.** PokeCommunity "do you read the dialogue" (543365): one player skips leader and villain talk ("let's just fight already!") and admits they "miss out on where I'm supposed to go next because I was mashing B". So the line that sends the player on must survive the trim, ideally as the LAST box (the one a masher lands on).
- **Repeated tutorials are the recognised bloat, not story.** GamesRadar (Legends Z-A) asks for skippable tutorials. Iwao (Legends: Arceus director, via hard-drive.net) said the copy-pasted intro text goes unnoticed because players skip it. By badge 8 a TM "how to use it" box is the 8th repeat: cut it first. A Bulbagarden counterpoint defends type tips, but only for the early game.
- **No hack found that documents trimming post-gym TM text** (one search). Hacks fix friction with systems (reusable TMs, buyable TMs in Crystal Clear, no HM teaching), not by rewriting leader text. So a text trim is not an established pattern; it is judgment.
- Sources: pokecommunity.com threads 543365, 531059; gamesradar.com Legends Z-A skipping tutorials; hard-drive.net ?p=14399; bulbagarden.net 94077; tvtropes PokemonCrystalClear.

## C437: Steven-to-cave (dread or admin) + a reading on Drake
- **Vanilla Emerald itself is the reference for this hand-off.** Steven sends the player to Sootopolis, the Cave of Origin has one path to Wallace, and Wallace explains the crisis (Bulbapedia Walkthrough Part 16). Emerald's cave is *smaller* than RS's. So between Steven and the climax the vanilla game already cuts walking and leaves the words in place.
- **The one community criticism of the sequence is that it's too SHORT, not too wordy.** A Smogon post calls the climax "a bit abrupt" and the return to clear weather "very quick". Fan pacing pieces (Gfinity) praise the Rayquaza sequence. No thread found complaining about Steven's or Wallace's text volume (two searches).
- **Design writing on pre-climax quiet** (blogs, weak sources): a drop into quiet after a spike makes dread stronger than constant noise (Algoryte). Calm only unsettles if the player expects it to break (Lighthouse Keeper). The approach does more work than the first phase of the fight (marshock200). Read: the boxes aren't the problem. Boxes that *explain* turn dread into admin.
- **Drake as the League's real wall is vanilla canon.** Vanilla team Shelgon 52 / Altaria 54 / Kingdra 53 / Flygon 53 / Salamence 55. Guides (RankedBoost, Supercheats) single out Salamence Intimidate and Flygon, and players are split ("extremely tough" vs "trained evenly, easy"). The answer is one-type (Ice Beam; 4/5 are 4x/2x Ice-weak). So a Drake above WALLY is the expected shape: a *type-check* wall, not a plateau. Test: does an Ice-holding party flip his seeded LOSS? If yes, the wall is readable.
- No Kaizo/Inclement Drake-specific data found.
- Sources: bulbapedia Walkthrough:Pokémon_Emerald/Part_16; smogon.com post 9751920; gfinityesports.com pokemon-emerald-might-just-be-peak-pokemon; medium.com/@algoryte art-of-fear; lighthousekeepergame.com/blog/pacing-tension-horror-game; marshock200.com high-stakes boss battles; rankedboost.com/pokemon/elite-four/drake/emerald; supercheats.com elite-4-drake; pokecommunity.com 323928.

## C436: League check vs WALLY (how to compare)
- **The E4 is an attrition gauntlet, not five boss fights.** Players and guides describe the League's difficulty as the run of fights *without a Pokémon Center* (Retro Dodo; GamesRadar calls VR → League the hardest stretch because of attrition). Insurgence Hard mode bans items in battle for both sides.
- **So a per-fight faint count can't settle "League easier than Wally".** Report (a) per-member faints with a full heal before each (comparable to WALLY), and (b) the carried no-heal chain Sidney → Champion. Only (a) is evidence for a Wally dial; (b) is the gauntlet's own texture.
- **Vanilla gap**: Wally VR ace GARDEVOIR 45; Sidney 46-49, Phoebe 47-51, Glacia 48-53, Drake 50-55, Wallace 57-58 (+4 from the first door).
- **Overpowered-catch warning** (PokeCommunity 179967): a pre-League Rayquaza makes the E4 "too easy"; never carry a legendary into the check.
- Sources: retrododo.com hardest-pokemon-games; gamesradar.com pokewalkthrough/26; wiki.p-insurgence.com Pokémon_League; serebii.net/emerald/elite.shtml.

## C435: Is a Victory Road Wally peak intended? + text-box trims
- **Convention: Victory Road IS the pre-League peak.** Emerald Kaizo's VR gauntlet ends on Winstrate Vito "much stronger than the previous trainers"; Wally Version players call VR Wally "almost wrecked us" as a highlight. ORAS fans remember the fight's *staging* (new music, confident Wally).
- **So the cost is where the fight is, not how hard it is.** "Harder than Wallace" only reads as a mistake if the E4/Steven feel easier than Wally on the same run.
- **No source on badge-ceremony length.** Editing defeat text can break the badge/TM flag chain; check flags and TM hand-offs after every cut.
- Sources: tvtropes.org PokemonEmeraldKaizo; pokecommunity.com 396859, 447641; bulbagarden.net post 5424352.

## C433: Release-candidate walk Hours 6-15 (what a feel rubric should score)
- **Beat chart = the industry artifact.** Uncharted 2 scores each chapter 1-5 for intensity; pacing = intensity:rest over a stretch (Schell's interest curve). Score the whole chain, not isolated arrivals.
- **Hoenn failure modes:** water routes 124-128 "vast, nothing in return" (CheatCC); difficulty hacks' mid-late game "goes soft" (Emerald Horizons 498874); HM friction.
- Sources: gamedeveloper.com Uncharted 2 pacing; arxiv.org 2408.15001; cheatcc.com; pokecommunity.com 498874.

## C417-C420: Loud postgame beat + Blackout (compacted C437; full text in git history)
- Red on Mt. Silver is remembered for structure: a long climb, "…" before and after, a team that mirrors the player's history. Grind-walled postgame bosses are a standing complaint; pitch at the party's band.
- Gen 3 Explosion = 250 power + target Def halved; Ghost takes 0 and the user still faints; Damp blocks it (makes Electrode catchable). Dark caves read as a bug unless visibly designed. Power Plant Voltorb = "greed punished" precedent.

## C380-C386 (compacted C437; full text in git history)
- R119 rival: players judge rival fairness by moveset, not level (Kaizo changelog). Gen 3 tag battles are engine-fragile; betrayal belongs in script.
- Winona: vanilla Tropius already has Chlorophyll + SUNNY_DAY/SOLAR_BEAM; map sun = permanent Chlorophyll wall (Inclement cut the endless-weather bonus to 20%). Shelly: permanent rain + Swift Swim is the known wall; memorable spikes sit on the critical path (Imperium Mt. Chimney).
