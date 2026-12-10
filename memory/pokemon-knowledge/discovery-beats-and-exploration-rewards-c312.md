# Discovery Beats & Exploration Rewards — What Works

**Cycle**: 425 (compacted C400; full C312-C399 text in git history) | **Date**: December 2026

---

## Exploration rewards (C312; web thin, mostly listicles)
- HGSS-style Hidden Grottoes (SoulGold hacks) and Pokémon Gaia's grottoes/temples/Dive maps get praise because they **reset daily** and hold rare items. Unbound gets praise for postgame collection.
- Anti-patterns: the Gen IV passive Journal (nobody reads it), GO-style "catch N commons" tasks, and Mirage Island (an RNG roll with no signal). Legends: Arceus tasks work because each asks for a *specific observed behaviour*.
- Takeaways: rewards must be **legible** (cue → place); one specific payoff per note; reuse the tide/time hooks for returns; Tell:Show rule (C298).

## Missable statics + titan framing (C315, C318)
- Bulbapedia's "permanently missable Pokémon" list exists because statics don't respawn; the official fix is a respawn after the Champion (FRLG/Emerald, Platinum+); SV v2.0.1 let players catch accidentally KO'd Titans. → A den hide flag is set **only on catch**.
- Inclement Emerald gives every static/gift 3+ perfect IVs: a placed mon should be *better* than a wild one. "Titan" implies a boss-feeling fight (higher level, held item, gated appearance).
- Headless mGBA Lua (`xvfb-run mgba-qt --script`) and expansion's mgba-rom-test exist; human-tester requests got no response (C317). Never gate content on testers.

## Quiet beats (C393, C399)
- **Lavender Town**: the dread comes from the place, not the text. **XY/ORAS ghost girl**: one line, never explained, and fans theorise *because* nothing answers (but Kotaku: "you probably missed" her). **Mt. Pyre reads as grief, not dread.**
- Rules: a dread beat needs a *normally safe* place turned wrong; show one thing and answer nothing (D1); put it on the critical path.
- **ORAS Memory Girl** (Lilycove PC): "the world remembers you", built from save data with no new flags. Lilycove is D1, so use R124/Mossdeep. Vanilla already rewrites Lilycove/Mossdeep NPC lines after Kyogre wakes (Hours 13-15 "world reacts" is taken), so quiet beats go *before* Seafloor.
- No hack is known for a quiet overworld beat that players noticed: an open niche.

## Steven's house rock display (C400, for v3.13; web thin)
- Guides (GamerGuides ORAS, Bulbapedia Mossdeep) describe the rock collection only as an *examine-able display*. In ORAS it shows "a variety of stones from across the regions", and guides say "nothing of import there at the moment". Players treat it as **set dressing**. No guide, wiki or thread quotes the Emerald text, and no hack or fan discussion of a changed shelf line turned up. The beat has no precedent and no expectation to break.
- Implication: read rate will be low (same risk as the ghost girl). The house is visited for DIVE (Emerald: after the Space Center) and later for Beldum, so the player has two chances to read the shelf, and the second one is postgame, while Steven is hidden after Seafloor.
- **C401 (Bulbapedia/StrategyWiki)**: the house is open on first arrival in Mossdeep, before the Space Center (Emerald moved the DIVE handoff behind the fight; in RS it was at the house with no gate). So a curious player may read the vanilla line *first*, learn "set dressing" and skip it on the DIVE visit (habituation). An object whose text changes is only re-checked when something signals it changed (TV Tropes "Developers' Foresight": reactive examine text is a reward for players who already re-check; few do). Also, gating on Steven's hide flag means the shelf goes back to vanilla after Seafloor, so the postgame Beldum visit (the second chance) shows the old line.

## Sootopolis / Route 128 windows (C406, for the next quiet beat)
- Bulbapedia Emerald Part 16: Sootopolis is reachable by DIVE **before** Seafloor (all items except HM07 can be taken early), but the Gym is locked until Rayquaza ends the crisis. So the pre-Seafloor city is an optional detour with no reason to go there (low reach, same risk as the shelf). The only critical-path visits are the crisis arrival (loud, vanilla NPCs already hiding/reacting) and the post-Rayquaza return (Wallace hands HM07, gym opens).
- Route 128: before Seafloor it is open sea plus the dive spot; after it, the vanilla surface scene (Steven, Maxie/Archie, extreme weather). No quiet room on the critical path there.
- Sound (Escapist, Game Developer "Musical Box", Super Metroid/FF7 essays): silence or a lone sound lands only **by contrast** with a loud stretch just before it; it fails when the area is already quiet. Best slot for a sound beat = right after the crisis music stops.

## Hour 15+ windows (C407; web thin, guides only)
- Sky Pillar is the Wallace-led wake-up scene, and the Lv70 catch comes postgame (Bulbapedia Part 18). Victory Road is reached via Surf + Waterfall at Ever Grande. Its only famous moment is Wally (LP Archive Crosspeice: "the true rival"; sources disagree on entrance vs exit placement in Emerald, so read VictoryRoad_1F scripts). Ever Grande's PC is "the largest in the game". The only remembered NPC is the 8-badge Cool Trainer gate.
- No guide, thread or LP mentions a quiet NPC or sound between Sootopolis and the League. The stretch is remembered as Wally + gauntlet (loud), so a quiet beat there has contrast on both sides. No precedent exists to copy or to break.
- **C408 "steps aside" reading risk** (Bulbapedia Roadblock list, Overworld Progression Obstacles draft): in Pokémon, an NPC who moves out of the player's path is almost always a **roadblock guard** (Pewter Route 3 kid, League reception badge check, Psyduck barricade). Players have learned to read the move as "a requirement was met". So v3.16's step-aside may read as a gate opening (the "puzzle" miss). It reads as courtesy only if she is visibly not a guard: no exclamation, she does not block the path before the move, and she turns to watch afterwards. Searches found no failed-challenger NPC in any main game or hack, so this has no precedent.
- Fan-game bug reports (Insurgence bitbucket "stuck", itch.io) show NPCs that move after a scene and end on the player's path, which soft-locks the game. The usual cause of an applymovement freeze in forum threads is a missing waitmovement, or a trigger whose var never changes, so it re-fires every step. Guard both cases with a walk-through test plus a re-entry test.

## Memory echo / met-location NPCs (C415, for Pacifidlog elder)
- Precedent: Gen 6 **Memory Rater** (Bulbapedia "Memory (game mechanic)") reads a mon's memory with a `<place>` slot filled from save data. The ORAS Memory Girl is the same idea. Players accept a stranger reading save data aloud if it's framed as the NPC *imagining* it.
- Gen 3 met-location values that aren't places (Bulbapedia GBA location index, PokeCommunity): **0xFE in-game trade**, **0xFF event/"fateful encounter"** (sources disagree), **0xFD gift egg** (overwritten with the hatch place on hatch). Colosseum/XD mons show wrong or odd met data in Emerald (ProjectPokemon #66811), and other-region places show as "faraway place" in later games. → Every non-MAPSEC value (and any MAPSEC out of Hoenn) must hit the D1 fallback line. The fallback is the common case for traded/imported leads, not an edge case.
- The starter's met place is Route 101 (Birch rescue), and eggs read as their hatch town, so most leads produce ordinary town names. The beat's weight sits on the elder never having seen any of them.

## Fog readability (C394; code-verified)
- In WEATHER_FOG_HORIZONTAL every sprite palette is pulled ~75% toward RGB(28,31,28) (field_weather.c ApplyFogBlend :674, spawn-time BlendPalette :842); contrast drops to ~¼ and hue is lost. On fog maps (Mt. Pyre, Route 120) design for **value + silhouette**: dark outline index, one solid bright core.

## Sound cues (C396)
- **Return of the Obra Dinn** chimes only per *batch of three* correct fates. A cue that fires on every entry loses its weight, and repeated uninformative SEs annoy players (uxdesign "Disruptive Audio").
- pokeemerald: SE_DEX_PAGE (109) = page turn + first-ink; the drawing sound is **SE_M_SKETCH (205)**; fallbacks SE_M_SCRATCH 155 / SE_CLICK 36. No hack has a pen SE.
- **C425 Blackout call-back (thunder lure)**: New Mauville's door is on an islet reached only by **Surfing east from Route 110 under the Cycling Road** (Bulbapedia, all RSE guides). Land traffic on Route 110 is the road/Cycling Road, not the water near the door, so a tile "near the entrance" is either on water (barely crossed) or far from it. Postgame Mauville traffic comes from **Trainer Hill, just north of Mauville on Route 111** (Serebii); a PokéCommunity report says the US release locks it until the E4 (forum claim, grep the Route 111 / TrainerHill_Entrance script). Wayfinding audio sources (game audio blogs, Dolby): a distant sound works as a *compass* only if it comes from one point, has no competing sounds, and the player has learned what it means. One unexplained sound is heard as ambience. The thunder already means "New Mauville" to a player who heard the arrival surge. No hack precedent found for a postgame audio lure.

## Sources
- C425: [Bulbapedia New Mauville](https://bulbapedia.bulbagarden.net/wiki/New_Mauville) · [Serebii Trainer Hill](https://serebii.net/pokearth/hoenn/trainerhill.shtml) · [PokéCommunity Trainer Hill thread](https://www.pokecommunity.com/threads/trainer-hill-on-pokemon-emerald.41163) · [Audiokinetic gamification pt2](https://blog.audiokinetic.com/game-audio-gamification-part-2/)
- C415: [Bulbapedia Memory](https://bulbapedia.bulbagarden.net/wiki/Memory_(game_mechanic)) · [Bulbapedia GBA location index](https://bulbapedia.bulbagarden.net/wiki/List_of_locations_by_index_number_(GBA)) · [Bulbapedia Faraway place](https://bulbapedia.bulbagarden.net/wiki/Faraway_place) · [ProjectPokemon Colosseum met data](https://projectpokemon.org/home/forums/topic/66811-incorrect-met-location-data-when-trading-colosseumxd-pok%C3%A9mon-to-emerald) · [PokeCommunity catch location](https://www.pokecommunity.com/threads/set-catch-location-command.216071/)
- C408: [Bulbapedia Roadblock](https://bulbapedia.bulbagarden.net/wiki/User:Team_Rocket_Grunt/Roadblock) · [Bulbapedia Overworld Progression Obstacles draft](https://bulbapedia.bulbagarden.net/wiki/User:Salmancer/Overworld_Progression_Obstacles_draft) · [Insurgence "stuck"](https://bitbucket.org/PInsurgence/insurgence/issues/993/stuck) · [PokéCommunity applymovement freezes](https://www.pokecommunity.com/threads/applymovement-freezes-rom-copied-xse-tutorial.412625) · [Porymap events manual](https://huderlem.github.io/porymap/manual/editing-map-events.html)
- C406: [Bulbapedia Emerald Part 16](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Emerald/Part_16) · [Bulbapedia Sootopolis Gym](https://bulbapedia.bulbagarden.net/wiki/Sootopolis_Gym) · [Escapist "Enjoy the Silence"](https://www.escapistmagazine.com/enjoy-the-silence/) · [Game Developer Musical Box 03](https://gamedeveloper.com/audio/the-musical-box-03-breaking-the-silence)
- C400-C401: Bulbapedia Emerald Part 14 + Mossdeep City + Steven Stone, StrategyWiki RS Mossdeep, TV Tropes Developers' Foresight, GamerGuides ORAS Mossdeep (URLs: git history)
- C399: Bulbapedia "Memory (game mechanic)", Route 124 · C396: DualShockers/TV Tropes Obra Dinn, uxdesign.cc · C394: Bulbapedia Fog · C393: Kotaku ghost girl · C315/C318: Bulbapedia missable list, Infinite Fusion wiki, Inclement PokeCommunity thread, mgba-mcp · C312: pokemoncoders 2026 list. Full URLs: git history.
