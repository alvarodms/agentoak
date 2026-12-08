# Pokemon Knowledge Base

Research findings about ROM hacks, community expectations, and design patterns -- gathered via web search by the ROM Hack Researcher advisor.

Each topic has its own research file under `memory/pokemon-knowledge/`.

---

| Topic | Cycle | File |
|---|---|---|
| (collapsed) C265-C309: trainer tooling, rival arcs, Changed Three, custom abilities/moves, polish patterns, gym dialogue/capstone (c299), champion witness framing (c303), type departure (c304), champion replacement (c306), Toxapex stall pitfall (c307). Applied; files remain in `pokemon-knowledge/` | 265-309 | grep by topic |
| Champion Design & Mid-Game Pacing (loud mid-game bosses, Shelly/Winona/T&L vanilla facts, tag-battle fragility; C417 loud postgame beat: Red/Mt. Silver grammar, no-grind band; C418 Blackout: Explosion vs Ghost/Damp, Power Plant mimic, dark-cave complaint; C420 B4 math: Gen 3 Def-halving, Rock/Steel resist, mutual-KO unconfirmed) | 420 | [champion-design-and-midgame-pacing-c298.md](pokemon-knowledge/champion-design-and-midgame-pacing-c298.md) |
| Custom Ability Design — Crit + Changed Three Parity | 311 | [tempered-blade-crit-ability-design-c300.md](pokemon-knowledge/tempered-blade-crit-ability-design-c300.md) |
| Tooling, Testing & Release Practice (+ C400 seed sweeps: expansion rigs RNG + PASSES_RANDOMLY rate tests; C402 generated playtests: PARAMETRIZE, circular-oracle risk; C405 scaffolder: inject + skip_if idempotency, trainer-count flag shift; C410 stale stamps: edit ≠ review, staleness = commits since review, stamp → executable claim; C411 bug-class sweep: 6 documented script traps + variant-analysis failure modes; C419 #226 call/callback softlock: field-lock left set, two match-call start paths, fixes in Randolocke/pokefirered; C421 re-firing triggers: setvar on every path, locks survive save/reload (Insurgence #2180/#1350); C422 discovery-glob collision: single-purpose test dirs, discriminator + planted non-playtest file, escape-hatch patches (SkyTemple AntiSoftlock) treat only the symptom; C423 dead coord triggers: Porymap warns for warps only, 3 causes = collision / elevation mismatch / forced-movement reach) | 423 | [v29-planning-json-tooling-landscape-c301.md](pokemon-knowledge/v29-planning-json-tooling-landscape-c301.md) |
| Learnset & Trainer Tooling (+ C385 slot reclaim, keep placeholder names) | 385 | [learnset-and-trainer-tooling-c302.md](pokemon-knowledge/learnset-and-trainer-tooling-c302.md) |
| Difficulty Mechanics — Item Bans, Bag Lock, Stat Boosts | 325 | [difficulty-mechanics-landscape-c306.md](pokemon-knowledge/difficulty-mechanics-landscape-c306.md) |
| Discovery & Quiet Beats (rewards, missable statics, quiet/dread beats, fog readability, sound cues, C400 Steven's rock display = set dressing, no precedent; C401 pre-win visit habituation + post-Seafloor revert; C406 Sootopolis/R128 windows, silence-by-contrast; C407 Hour 15+ windows: no remembered quiet beat Sootopolis→League; C408 step-aside = roadblock-guard grammar risk; C415 met-location echo: Memory Rater precedent, 0xFD/0xFE/0xFF non-place values) | 415 | [discovery-beats-and-exploration-rewards-c312.md](pokemon-knowledge/discovery-beats-and-exploration-rewards-c312.md) |
| Boss Species Reuse & Elite Four Identity (#193) | 317 | [boss-species-reuse-and-e4-identity-c313.md](pokemon-knowledge/boss-species-reuse-and-e4-identity-c313.md) |
| Custom Shiny Palette Design (#163) | 319 | [custom-shiny-palette-design.md](pokemon-knowledge/custom-shiny-palette-design.md) |
| Double Battle Boss Design (Juan, T&L Levitate/EQ, Space Center partner, Plusle/Minun + Helping Hand, teach→test-later) | 400 | [doubles-boss-design.md](pokemon-knowledge/doubles-boss-design.md) |
| Steven Rematch Design & the Regi Question (#194) | 321 | [steven-rematch-and-regi-question-c308.md](pokemon-knowledge/steven-rematch-and-regi-question-c308.md) |
| v3.0 Opener — Trainer Cap, ID Reclaim, Notebook Key Items, believers; C407 slot exhaustion: relocate flags vs recycle rematch tiers; C409 one ID / many parties: pret difficulty-party pattern, expansion party pools, post-battle loop report; C412 identity accessor: expansion GetTrainerClassFromId, #9244 sanitize fix, #10854 partner leak; C413 defeat-time identity leaks (Gastly92#548), Joey "never updates"; C414 DAX: Vibrava (35-44) = un-grown joke, Flygon (45) = growth; C416 starter-keyed lead = rival grammar / "AI cheats" risk, water-tile NPC elevation is tile-driven | 416 | [trainer-cap-and-notebook-item-v30.md](pokemon-knowledge/trainer-cap-and-notebook-item-v30.md) |
| Betrayal Beat Design (worn "kind adult = villain" twist; motive + setup decide reception; C404 "win but lose" = Heads I Win, Tails You Lose: the cause must sit outside the fight) | 404 | [betrayal-beat-design.md](pokemon-knowledge/betrayal-beat-design.md) |
| v3.1 Physical Register — Weather, Overworld Events, Place Encounters (+ C383 R119 weather) | 383 | [v31-physical-register-weather-events.md](pokemon-knowledge/v31-physical-register-weather-events.md) |

Older research files (Cycles 47-264) remain in `pokemon-knowledge/` for reference but are not indexed here — findings were applied and are now in the codebase.
