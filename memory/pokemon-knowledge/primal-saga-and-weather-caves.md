# Primal Saga & Weather Caves (Terra/Marine postgame)

**Cycle**: 428 | **Date**: December 2026

---

## Vanilla Terra/Marine rules (Bulbapedia Terra Cave / Marine Cave)
- Both appear only after the Hall of Fame; the Weather Institute man names ONE route with abnormal weather. Terra = Routes 114/115/116/118; Marine = Routes 105/125/127/129 (deep water + dive).
- **They rotate**: if the player is slow, the active cave disappears for a while and the OTHER one appears somewhere new. They never appear together. (pokeemerald: step-counter driven; read the abnormal-weather code for the threshold before reopening.)
- Each closes for good once its legend is caught OR defeated. After Kyogre, the Marine deep-water patch itself stops appearing.
- Implication for tech-debt 425b: reopening the vanilla rotation after a fixed-site saga cave brings the rotation timer back. A saga site that the rotation can overwrite, or a vanilla Groudon/Kyogre cave that reopens after the Primal of the same species was already taken, makes a second copy of a one-of legend or moves the door away from Birch's directive.

## Player sentiment (thin)
- No broad complaint thread found about the random relocation. One PokeCommunity "Caves of Terra and Marine" post calls them "somewhat nice in concept" but wished the postgame Groudon/Kyogre had been placed in **Mt. Chimney / Seafloor Cavern**, the story places. That supports the saga's Seafloor Cavern walk-in for Primal Kyogre.
- No hack found that documents a Primal Kyogre walk-in in Seafloor Cavern (R.O.W.E., Emerald Horizons, Azure threads mention vanilla Groudon/Kyogre postgame only). No precedent to copy.

## Sky Pillar / Rayquaza (C427, saga step 3)
- Bulbapedia Sky Pillar: in Gen III, **except the first Emerald visit with Wallace**, the Mach Bike is required: cracked tiles on 2F and 4F must be crossed at speed; slowing or walking on one drops the player to the floor below. The first visit has fewer cracks (a different layout/metatile state), so a playtest that only covers the story visit does NOT prove the postgame climb. Rayquaza waits at the top at Lv70; entry is the Route 131 cave (Surf).
- Guides say to swap Acro → Mach at the Mauville bike shop: a player holding the Acro Bike reaches 2F and is stuck. This is the obvious walk-in failure (no NPC hint in vanilla beyond the bike shop).
- Known glitch (Glitch City wiki "Sky Pillar glitch"; Bulbapedia Gen III overworld glitch list): one 2F cracked tile (0,8) drops the player onto an otherwise unreachable rock on 1F. A reach/world-graph lint should treat "fall" edges (cracked tile → lower floor) as warps, or it will miss pockets like this.
- Precedent: Delta Emerald (cancelled) and Epsilon Emerald port the ORAS Delta Episode with Mega Rayquaza; no player reaction to either's Sky Pillar found. ORAS Delta reception is split (great story vs "errand-running"; Zinnia too easy because Rayquaza walls her Dragons). Errand complaints support a short walk-in, not a fetch chain.

## Mach Bike run-up for a harness hold step (C428)
- Secondary analysis of bike.c (blakecrosley.com, unverified against source): Mach speed tiers walk → fast → faster; bikeFrameCounter +1 per step, cap 2, so steps from standing take 16, 8, then 4 frames (~15 tiles/s, matches Bulbapedia). A fan guide says top speed needs about 3 tiles of run-up.
- Implications: a hold step must keep the D-pad held across steps (releasing, turning or bumping resets speed, per Bulbapedia), needs 2+ clear tiles before the first crack, and should assert speed/tier, not just position. Planted fails: Acro Bike, a walkTo (per-step taps), a 1-tile run-up. Grep `CrackedFloor` / `bikeFrameCounter` locally before trusting these numbers.
- Search found no Archipelago Emerald Sky Pillar rule text; its apworld (GitHub, worlds/pokemon_emerald) is the nearest public "flag + item reachability" model for a saga liveness lint.

## Sources
- [blakecrosley.com movement tables](https://blakecrosley.com/blog/pixel-art-motion-on-iphone) · [Hoenn Field Guide bikes](https://mikersays.github.io/pokemon-emerald-tips/bikes.html) · [Bulbapedia Mach Bike](https://bulbapedia.bulbagarden.net/wiki/Mach_Bike) · [Bulbapedia Bike obstacles](https://bulbapedia.bulbagarden.net:443/wiki/Bike_obstacles) · [Archipelago Emerald](https://archipelago.gg/games/Pokemon%20Emerald/info/en)
- [Bulbapedia Sky Pillar](https://bulbapedia.bulbagarden.net/wiki/Sky_Pillar) · [Glitch City Sky Pillar glitch](https://glitchcity.info/wiki/Sky_Pillar_glitch) · [Bulbapedia Gen III overworld glitches](https://bulbapedia.bulbagarden.net/wiki/List_of_overworld_glitches_in_Generation_III) · [Sportskeeda Delta Episode](https://www.sportskeeda.com/pokemon/peak-pokemon-fans-praise-post-game-delta-episode-omega-ruby-alpha-sapphire)
- [Bulbapedia Terra Cave](https://bulbapedia.bulbagarden.net/wiki/Terra_Cave) · [Bulbapedia Marine Cave](https://Bulbapedia.Bulbagarden.net/wiki/Marine_Cave) · [PokeCommunity Caves of Terra and Marine](https://www.pokecommunity.com/threads/caves-of-terra-and-marine.324636) · [R.O.W.E. thread p38](https://www.pokecommunity.com/threads/pokemon-r-o-w-e-2-0-an-open-world-version-of-pok%C3%A9mon-emerald-gen-9-16-badges-sevii-islands-following-pok%C3%A9mon-costumes-and-much-more.442592/page-38)
