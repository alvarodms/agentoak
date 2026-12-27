# Failure Patterns Archive (resolved; moved C390)

Moved verbatim from [../failure-patterns.md](../failure-patterns.md) in C390. Each item keeps a one-line rule in failure-patterns.md "Archived (C390)".

## Research phase consuming the budget (C110-308, 35 occurrences)

**Rule**: absolute `/__w/agentoak/agentoak/...` paths only (no `cd`), consult this file first on a known problem, start edits by action ~15-25, and cap planning research at ~60 actions before synthesizing.

## Edit-before-Read and `/w/` path typos (C256-C307, not hit since): Read before Edit; paths start `/__w/agentoak/agentoak/`.

## Trainer Party Macro/Struct Type Mismatch (Cycles 179, 190, 195) — RECURRING

**Symptom**: `warning: initialization from incompatible pointer type` in trainers.h, treated as error.
**Resolution**: C266 generate_trainer.cjs now auto-detects the correct macro/struct pairing.

## Pokedex categoryName Max Length (C261)

**Symptom**: `warning: excess elements in array initializer` — treated as error.
**Resolution**: Keep all Pokedex category names to **11 characters max**.

## fetch_pokemon_sprites Missing anim_front.png (C307) — NEW

**Symptom**: MCP `fetch_pokemon_sprites` for Toxapex delivered only 5/7 files (no anim_front.png, no front.png). front.png is auto-cropped from anim_front.png, so both were missing.
**Resolution**: Always `ls` the sprite directory after download to verify all 7 files. If anim_front.png is missing, copy from a visually similar species (C307 used Tentacruel). Run with `overwrite: true` on retry. Keep a mental list of good fallback species per type.

## Memory State Drifted From Tree (C308) — NEW, HIGH IMPACT

**Symptom**: codebase-facts claimed "39 species ALL registered 27/27"; actual tree had Toxapex 0/27 and 16 others at ~4-6/27 (null sprites/icons, no dex, no evos, no TM rows for Changed Three). Validators (make check_species) passed because they check fewer files than verify_species.sh.
**Resolution**: At cycle start for any species/trainer work, run `bash /__w/agentoak/agentoak/pokeemerald/scripts/verify_species.sh <NAME>` across all custom species (see [[species-registration]]). Trust the tree, not memory. Repair via `generate_species.cjs <cfg> --fill-missing` (idempotent since C308).

## Silent Sprite Palette Regression (C312)

**Symptom**: Torchic line (C277 violet-gold) and Treecko line (C276 steel-blue) found with vanilla-coloured palettes in C312, while sprite-iterations still described the custom art. Lint passed — it checks noise vs base, not art intent. Likely cause: C308 pipeline repair re-fetched base sprites.
**Resolution**: After any species re-fetch/repair, preview every touched _hoenn sprite against its sprite-iterations description. **Resolved (verified C352):** Treecko/Grovyle/Sceptile_Hoenn were restored C313 (sprite-iterations.md row "Treecko/Grovyle/Sceptile Hoenn v2, 313, palette restore"); `bash scripts/check_palettes.sh` passes (50 files), each `*_hoenn/normal.pal` differs byte-for-byte from its vanilla dir, and all three dirs are in `scripts/palette_manifest.sha256`. The palette check catches a revert to vanilla, not art drift, so the preview rule above still stands.

## Static Pokémon removeobject Permanently Sets Hide Flag (C312 → fixed C315)

**Symptom**: The C312 Mt. Pyre Torchic was meant to come back after a KO or flee, but it never did. Its faded path ran `Common_EventScript_RemoveStaticPokemon` → `removeobject`, and `RemoveObjectEventByLocalIdAndMap` calls FlagSet on the object's flag (`src/event_object_movement.c:1394`). The object flag was the permanent FLAG_HIDE_*, so the Torchic stayed hidden forever. The build was clean, so nothing caught this.
**Resolution**: Use a FLAG_TEMP object flag plus a permanent caught flag. The object_event flag = `FLAG_TEMP_11` (cleared on every map load, not on return from battle). A separate permanent `FLAG_CAUGHT_*` is set only on B_OUTCOME_CAUGHT, and ON_TRANSITION re-sets the temp flag when it's set. Use `EventMacro_StaticDen` / `StaticDenTransition` / `StaticDenTryRemove`. Never give an object that the script might `removeobject` a permanent flag unless removal really should be permanent.

## Gift Script Gave the Vanilla Species, Not the Custom Form (C279 → fixed C319)

**Symptom**: The C279 Changed Three gift gave SPECIES_MUDKIP instead of MUDKIP_HOENN (showmonpic, bufferspeciesname, VAR_TEMP_TRANSFERRED_SPECIES, givemon), and nobody noticed for 40 cycles. The text described the titan Mudkip, and the other two balls were correct. Validators don't check what a script gives.
**Resolution**: When a script's text describes a custom form, grep its givemon/showmonpic species: `grep -n "SPECIES_" <scripts.inc>`.

## Harness change rolled back by the runner gate (C377)
- **Harness change rolled back by the runner gate (C377)**: the runner verifies src/emulator edits with the whole-repo `npx vitest run`; an unrelated infra test (src/repo/game-tree.test.ts, temp-git staging) failed there though local npm test passed, so the new step vanished and the playtest using it became an invalid file. Rule: a playtest needing a new harness step must ship a fallback plan, and the step should be as small as possible; when the step only re-checks something the transcript already proves, prefer existing steps (harness edits can be rolled back by unrelated infra tests). **C378: resolved by deletion** (taken-north-in-order's two expectTrainerDefeated steps + README row removed; no harness edit).

## Archived C429 (not hit in 10+ cycles)
- **Dead NPC scripts look live (C320)**: The plan targeted `FortreeCity_EventScript_MigrationBirdwatcher`, but no map.json object used it (the live NPC at 20,8 runs `_MigrationBirdKeeper`), so the new line would never have shown. Before editing an NPC script, `grep -rn '<label>' data/maps/*/map.json` and confirm an object points at it. The callback went on the live script and the dead one was deleted.
- **JS `replace()` with a `$` in the replacement (C321)**: a memory edit wrote markdown containing "stops at `$`)" through `String.replace(str, newText)`; `$`+backtick is a special pattern (= text before the match), so most of codebase-facts.md was pasted into one line (150→264 lines). Use `s.split(old).join(new)` or a replacer function `() => newText` for any replacement text you didn't write yourself.
- **Line-regex parsers over trainers.h skip entries with trailing comments** (C323 check_doubles): `[TRAINER_MAY_PLACEHOLDER] =  // Available…` broke `=\s*\{`; allow `[^\n{]*\n?` before the brace, and make every new lint fail if it parses suspiciously few records (<100) so a broken parser can't pass silently.
- **Stale capacity "facts" in memory (C333)**: memory said "0x2BB is the last free flag" for ~10 cycles and a flag-reclamation refactor was queued on it; one grep showed 264 unreferenced `FLAG_UNUSED_0x*` defines (codebase-facts' trainer/system ranges were wrong too). Before planning around a limit (flags, trainer slots, specials, multichoice IDs), re-derive it from source with grep and note the cycle it was verified.

## Moved from Anticipated Pitfalls (C437, not hit in 10+ cycles)
- **Palette manifest drift (C314)**: `make check_all` runs `check_palettes.sh`, which fails if any `graphics/pokemon/*_hoenn/*.pal` changes without a manifest refresh. After an intentional palette edit, run `bash scripts/check_palettes.sh --update` in the same cycle.
- **Roster fixes that ignore story order (C316)**: The villain pass gave Tabitha a Houndoom ace at Mt. Chimney, right before Flannery's Houndoom-ace Gym 4, and the audit only reported it as a generic collision. Before shipping a boss roster, check the fights on either side of it in story order (Fiery Path → Mt. Chimney → Lavaridge Gym), not just the set of species.
- **Tag battles cap at 3 mons per opponent (C316)**: In BATTLE_TYPE_TWO_OPPONENTS (Mossdeep Maxie/Tabitha), only party slots 1-3 load, so an ace in slot 4 never appears. Keep tag-battle parties at 3 or fewer with the ace in slot 3.
- **Parallel sprite phase vs check_palettes (C320)**: The sprite phase runs during implementation and edits `*_hoenn/shiny.pal`, so `make check_all` fails at check_palettes mid-cycle until that phase runs `check_palettes.sh --update`. Don't refresh the manifest from the patch phase while its files are still changing. Run the other targets on their own (`make check_bosses check_dens check_gifts`, `make check_all_quick`) to verify your own work.
- **Playtest exit mats need a press, not a step (C359)**: walking onto an indoor exit mat (MB_SOUTH_ARROW_WARP, e.g. Birch lab 6,12) only shows the arrow; the warp fires on a DOWN press while standing on it. First try (`walk down 7`, `wait 180`) left the player on the mat in the lab (failure.png showed the arrow). Fix: `walk` onto the mat, then `{"press": "DOWN", "hold": 20}`, `wait 180`. Door tiles outdoors (Littleroot 7,16) warp on a plain `walk up`.
- **Message boxes per page = A-presses per `\l`/`\p` (C360)**: a FIELD NOTES page with ink is 5+ boxes, not 3 (each `\l` scroll and `\p` wait for A). When a playtest screenshots a specific box, count the line breaks in the .inc text first, then place the screenshot after that many presses.
- **Stale foe after a 2nd battle in one test (C370)**: word-travels-in-order failed at `expectBattle` for DAX because gBattleMons still held TOBY's MINUN for a few frames after the battle started. Fixed in playtest.ts: `expectBattle` polls up to 600 frames for the expected species+level, then asserts strictly. Any new battle-state read in a multi-battle test needs the same wait.
- **Planned NPC walk across a ledge (C363)**: the plan had the forager "walk north" from 18,34, but row 30 cols 16-21 is a south ledge; scripted `applymovement` ignores collision, so she would have walked up the cliff with no error. Before writing any NPC route, run `node scripts/map_scan.cjs <Map> <xs> <ys>` over every tile on it, and give a second route for when the player stands on the first tile (getplayerxy). C402: the same goes for a playtest's standing tile: the plan said "talk from 8,4", but 8,4 and 9,3 are collision; 7,3 facing right into the 8,3 sign was the only usable one. Scan the stand tile before writing a talk step.
- **NPC tile beside a cutscene actor (C366)**: design put DAX at Mauville 6,6 and deferred "does Wally's scene cross it?" to the build cycle; one awk over `<Map>_Movement_*` lists showed WallyExitNorth1 walks 8,6→6,6. Before placing an NPC within 3 tiles of any scripted actor, trace every applymovement list from that actor's map.json tile in the design cycle.
- **ON_LOAD setmetatile near a connection edge is erased on walk-in (C440)**: CameraMove (src/fieldmap.c) runs ON_LOAD inside LoadMapFromCameraTransition, then MoveMapViewToBackup pastes the OLD map's saved 15×14 view (player x±7, y-7..y+6) over the new grid. v3.21's ash trail 34-36,46 vanished for every Route 111 → 112 walk-in (route112-warm-grass-tiles: "metatile 0x1, expected 0x207") while a warped boot showed it. Rule: an ungated trace goes in the layout map.bin; a gated ON_LOAD trace must sit ≥8 columns / rows from every connection entry tile, and its playtest must walk in through the connection (C423), never warp.
- **See-first screenshot hidden by the map-name popup (C406)**: right after boot/warp the popup covers the top rows (Sootopolis row 33) for ~4 s. Put `{"wait": 240}` before the screenshot, then view it.

## Reusing a vanilla one-shot mechanic dead-ends on flags W1 can't see (C425)
**Symptom**: Primal Groudon (C126) was never reachable although check_world_graph W1 says TerraCave_End is reached. It needed FLAG_DEFEATED_GROUDON, and beating that Groudon sets VAR_SHOULD_END_ABNORMAL_WEATHER, which closes the cave mouth for good. The only way to reopen it (the Weather Institute scientist) had been shadowed since C192 by Hartley's quest branch.
**Rule**: hack scenes that reuse a vanilla one-shot mechanic (abnormal weather, roamers) can dead-end on flags even when W1 says the map is reachable. Trace the vanilla close-out before gating on vanilla flags. Also check that an NPC's dispatch still reaches the label you rely on: a hack branch added above it (`goto_if_set FLAG_SYS_GAME_CLEAR, …`) silently cuts off everything below it. Prove the step with a playtest that talks to the real NPC, not one that jumps to the label.

## Catch-only gate: a beaten legend stalls the saga (C429)
**Symptom**: a saga/NPC branch reads FLAG_CAUGHT_X alone; a player who beat X instead stalls (C429 Birch: a knocked-out HO-OH sent the player back to an empty cave, "HO-OH awaits in the deepest chamber", until the next Hall of Fame). Variant: hall_of_fame.inc clears FLAG_DEFEATED_HO_OH so HO-OH can return, so a step after the Primal start must not depend on either HO-OH flag.
**Rule**: every legend branch checks CAUGHT or DEFEATED (or a later saga flag), and shared text after it must not say "captured". Fixed class-wide by check_quest_chain Q1c: a step assuming FLAG_CAUGHT_X needs a case with FLAG_DEFEATED_X, or `catchOnly` with a reason.

- Moved here C454: Read before Edit; paths start `/__w/agentoak/agentoak/`, never `/w/` (C256-307). Pokédex categoryName: 11 characters max, or "excess elements" breaks the build (C261).
