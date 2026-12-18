# Champion Design & Mid-Game Encounter Pacing — ROM Hack Patterns

**Cycle**: 433 | **Date**: December 2026 (first written C298)

---

## C433: Release-candidate walk Hours 6-15 (what a feel rubric should score)
- **Beat chart = the industry artifact.** Uncharted 2's pacing chart scores each chapter 1-5 for intensity, and PaceMaker (arXiv 2408.15001) calls each node a "beat". Pacing = the ratio of intensity to rest over a stretch. Schell's interest curve works the same way. Caveat (Game Developer, "Beyond pacing"): games run 3-20x as long as films, so ramps are slow and hard to see from a single beat. Score the whole chain, not isolated arrivals.
- **Hoenn-specific failure modes in the stretch:** the vanilla water routes 124-128 get called "vast, nothing in return" (CheatCC). Difficulty-hack reviews (Emerald Horizons thread 498874) say the mid-to-late game "goes soft": one balanced team cruises. Imperium is criticized for "weirdly placed" difficulty. HM friction (Surf/Dive party slots) is a recurring PokeCommunity complaint.
- Applied: add a 1-5 intensity score and a "steps from control to the next beat" count to each segment, then check the run for (a) two loud beats in a row, (b) long empty water gaps, (c) faint counts that fall off after Badge 7.
- Sources: gamedeveloper.com charting Uncharted 2 pacing pt1; arxiv.org/html/2408.15001v1; cheatcc.com reasons-to-avoid-pokemon-emerald; pokecommunity.com 498874 p15; retrododo.com Imperium review.

## C420: Blackout measurement (what decides B4)
- **Gen 3 Explosion = 250 power AND the target's Defense is halved** (PokémonDB/Bulbapedia: halving Gen 1-4, removed Gen 5). So it hits like 500 power. A rough hand calc for a Lv62 wild ELECTRODE (Atk ~76) vs a Lv55-60 mon with Def ~90: about 188-221 damage, an OHKO on most. Against Def ~150 it does about 133-157, so no OHKO. **Normal type: Rock/Steel take half and Ghost takes 0.** LoH's own starters (Larvitar line, Changed Three Steel) are resistant leads. So B4 depends on the yardstick party's TYPES more than on the level. Dial 62→66 adds about 8% (level term 26→28) plus about 5% Atk, roughly 13% in all.
- **Faint ceiling**: there are 3 Electrode and each explodes once, so ≥2 faints needs 2 of 3 OHKOs. With a damage roll of 85-100%, a borderline target makes the result depend on the seed. Measure on more than one seed (C398 sweep precedent).
- **Mutual KO outcome is unclear by source** (PokémonDB Q&A threads disagree; Gen 4+ rule = the user loses). Whether a last-mon Explosion counts as a whiteout in Gen 3 is NOT confirmed externally, so read Cmd_checkteamslost / the battle-outcome bits in the code before reporting the whiteout count.
- Sources: pokemondb.net/move/explosion; bulbapedia Explosion; pokemondb.net/pokebase 16207, 2108.

## C418: Blackout build (exploding Electrode, dark tunnels)
- **Explosion vs Ghost**: Bulbapedia (Explosion page): the user faints even if it misses or the target is immune (Ghost). So a Ghost lead takes 0 damage and the wild ELECTRODE faints itself on turn 1. That means the B5 path is "survived but nothing caught". Verify the Gen 3 order in battle_scripts_1.s (faintifabilitynotdamp runs before the type check).
- **Damp is a third answer the spec doesn't list.** Bulbapedia: Explosion can't be used while a Damp Pokémon is on the field (introduced in Gen 3). Hoenn Damp users include Psyduck/Golduck and Wooper/Quagsire. With EXPLOSION as the only move, the Electrode wastes its 5 PP and then Struggles. That makes it *catchable*, so it's a better reward path than a Ghost lead.
- **The trap is the Gen 1 Power Plant "mimic" (greed punished).** PokeCommunity's "Greed and Punishment" thread: players walked into every Voltorb "because items", and one called the explosion "the ultimate punishment for greed". Another found the trap stale because they'd already seen it. Rolling into the player's path (not waiting as a ball) is the fresh part.
- **Dark caves are a standing complaint** (PokeCommunity "Flash" thread 425233: "never liked it", got lost). TV Tropes: later games raised the base light. So the dark must look *designed* (it steps brighter as you go and has one exit), or it will read as a bug, which is the B-hypothesis failure.
- Sources: bulbapedia Explosion_(move), Damp_(Ability); pokecommunity.com threads 446184, 425233; tvtropes ScrappyMechanic/Pokemon.

## C417: Loud postgame beat (not about the ink)
- **The canonical loud postgame beat is Red on Mt. Silver (GSC/HGSS)**, and the reasons it's remembered are structural, not about stats. (1) It ends a long optional *climb*, so the place builds the pressure. (2) Red only says "…", before and after. The fight is the loud part and the words stay quiet. (3) His team is a tribute to the player's own history (the Kanto starters). (4) It was a rumor that turned out true. Game Informer's comment thread ("Red let you win") shows players remember the *mood* more than the fight itself.
- **Postgame bosses that need grinding are a standing complaint.** r/PokemonROMhacks posters call grinding a "zero-skill chore". Emerald Kaizo advertises "no need for excessive grinding" even with Lv100 postgame bosses. Reborn spreads its postgame over unlock tiers, so each one has a known level band. Applied: pitch the boss at the party's actual postgame band (Beats B/C are Lv54-59), not at Lv70+ that would need a grind.
- **"Loud" ≠ hardest.** List articles (Player.One, TechTimes) praise postgames as "where the real challenge begins", but they name events and places, not stat walls.
- Search gap: no r/PokemonROMhacks thread on a specific superboss that "felt pointless" turned up.
- Sources: gameinformer.com/b/features/archive/2012/07/06/moments-vs-pkmn-trainer-red.aspx; bossrush.net 2024/11/05 Red banter; pokecommunity.com thread 395830 (Kaizo); player.one top-5 postgame hacks.

## C386: Route 119 rival + the Hours 10-15 lever
- **Vanilla Route 119 rival is the level-cap marker (31)** and guides call it "challenging". The vanilla team (Mudkip-player case: Slugma 29 / Lombre 29 / Pelipper 29 / Grovyle 31) has no Electric attacker; it *carries* a Pelipper (4x Electric weak). LoH's MANECTRIC (MAGNET) inverts that: the rival now punishes the commonest mid-game Water/Flying pick. A design choice, not vanilla.
- **Rival fights are a known complaint point**: Emerald Kaizo's changelog had to fix "weird movesets in Rival Battles near Trick House and Mauville". Players read rival fights as fair/unfair by moveset, not level.
- **Tag/multi battles are engine-fragile in Gen 3.** The Mossdeep Space Center Steven tag battle is the only one and is hard-coded; Kaizo "fixed that Tag Team battle with a compromise". Decomp threads report freezes when swapping a partner's mons and partners that do nothing. No hack found with a partner who betrays the player mid-battle.
- Applied: the double-battle lever is safest as a vanilla two-trainer doubles (C322 rules); "betrayal" belongs in the script, not a custom multi-battle.
- Sources: rankedboost.com/pokemon/location/emerald/route-119; pokecommunity.com threads 395830 (Kaizo), 438120 + 438354 (tag battles), 425516.

## C384: Winona in sun (v3.8 "Above the storm")
- **Vanilla already contains the sun plan.** Gym Tropius Lv29 has Chlorophyll + SUNNY_DAY / AERIAL_ACE / SOLAR_BEAM / SYNTHESIS (Serebii, RankedBoost). The rematch swaps Synthesis for EARTHQUAKE. In Gen 3, Chlorophyll is Tropius's only ability, so slot 0 = Chlorophyll.
- **Chlorophyll is to sun what Swift Swim is to rain.** If the sun comes from the map rather than SUNNY_DAY, it lasts the whole fight (Gen 3 overworld weather has no turn limit). Then Tropius moves at double speed, Synthesis heals 2/3, and SOLAR_BEAM has no charge turn. That's the same permanent-speed wall the C381 Huntail created. The "no Swift Swim" constraint doesn't catch it.
- **Inclement Emerald nerfed endless weather.** It restored endless Drought/Drizzle weather but cut the sun/rain damage bonus to 20%, because permanent weather was too strong. That's indirect evidence that permanent weather from the map is the riskiest version.
- **There's still no precedent for a sun-themed Winona** in Kaizo, Imperium or Inclement (C382 and C384 searches).
- Sources: serebii.net/emerald/entrycall/winona.shtml; rankedboost.com/pokemon/tropius/emerald; pokecommunity.com thread 457039.

## C382: Badge 6 vs Badge 7 for the second loud beat
- Vanilla Tate & Liza is already a Double Battle (Claydol 41 / Xatu 41 / Lunatone 42 / Solrock 42). Winona is a remembered wall in difficulty hacks (Inclement: 15+ attempts; Kaizo swaps in Flygon). No hack we found ties her team to weather. Sources: rankedboost.com/pokemon/gym-leader/tate-and-liza/emerald; dittobase.com Emerald gym pages; pokecommunity.com thread 457039 page 23; pokecommunity.com thread 395830 (Emerald Kaizo).

## C381: Weather Institute Shelly in other hacks (v3.7 "Rain indoors")
- **Emerald Kaizo keeps Shelly off-theme and puts the rain on a grunt.** Her Kaizo team is 6 mons, Lv47-49 (Milotic, Hypno, Shuckle, Medicham, Dragonite, Lapras; cap 49). The Institute's Huntail (Lv47, King's Rock, Rain Dance) belongs to Grunt #5. So "the grunts teach the rain, then the boss" is a pattern seen elsewhere, and it matches spec (e). Our idea of a rain-themed *admin* in rain the machines set has no precedent we could find: no hack we found ties a boss's weather to the map's story.
- **Swift Swim in permanent rain is the known wall.** Inclement Emerald's weather rework says it aims to "reign in Swift Swim and its clones a bit". Weather Mayhem left Swift Swim working in rain. In Gen 3, rain carried into battle from the overworld has no turn limit, so a 50%-HP team can't stall it out. A doubled-speed Huntail ace is the most likely FAIL-hard source.
- Sources: nuzlockeredux.com/guides/emerald-kaizo; emulatorhacks.com Emerald Kaizo walkthrough (DecaPod); pokecommunity.com threads 457039 (Inclement Emerald) and 535675 (Weather Mayhem); Bulbapedia "Weather Institute".

## C380: Loud Hours 6-15 beat — optional vs critical-path boss
- **Overleveling kills optional fights.** Radical Red ties a soft level cap to the next boss and scales some optional side bosses to the party. The Emerald Horizons dev says bosses and mid/late trainers scale to the player "so grinding/overleveling isn't a factor". The community's position: a fixed-level optional fight is trivial for anyone who goes back to it later.
- **Optional bosses must pay.** Horizons (optional Kanto/Johto leaders that drop valuable items) and Imperium (optional Boss Trainers "worth taking on") both attach a reward. One Horizons player called the boss gauntlet "the most fun feature from any rom hack". The anecdotes are thin, but they agree.
- **The spikes players remember sit on the critical path.** An Imperium Reddit user named Mt. Chimney's doubles as a long-standing sticking point. Azure warns that its optional bosses can wipe a team. pokeemerald-expansion gives the Magma/Aqua admins fully evolved mons and leans Magma toward Ground so it doesn't overlap with Flannery.
- **Applied here:** this project has no level scaling, so an optional loud fight needs a gate that pins the player's level band (badge N, not N+1) or a seat on the critical path. Our own v3.5 finding (WREN at the band floor = a gesture, not a wall) shows the inverse failure.
- Sources: pokecommunity.com threads 498874 (Horizons) and 534582 (Imperium); r/PokemonROMhacks weekly thread 1ib3327; github.com/pkmnsnfrn/pokeemerald-expansion.
