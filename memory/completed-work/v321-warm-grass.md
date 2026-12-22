# v3.21 "Something warm in the grass": probe evidence (C439, read-only; build C440)

Spec: strategy-notes.md section "v3.21 Something warm in the grass". No ROM file was changed in C439.

## (a) Burnt metatile
- LAYOUT_ROUTE112 (data/layouts/layouts.json): 40×60, primary gTileset_General, secondary gTileset_Lavaridge.
- Candidates in include/constants/metatile_labels.h (gTileset_Lavaridge): `METATILE_Lavaridge_AshGrass 0x207` (behavior MB_ASH_GRASS 0x24, raw 0x0024: no encounter type) and `METATILE_Lavaridge_LavaField 0x271` (MB_MOUNTAIN_TOP, raw 0x000c; only effect is BATTLE_TERRAIN_MOUNTAIN, battle_setup.c:677). Route 113's ash grass is `METATILE_Fallarbor_AshGrass 0x20A` in a different tileset, so it is not usable on Route 112.
- Route 112 uses 0x271 268 times (Mt. Chimney slope tops), 0x207 zero times.
- Rendered (throwaway /tmp renderer over tiles.4bpp + metatiles.bin + palettes; primary pals 0-5, secondary 6-12): LavaField is a flat pink-brown slab, the same colour as the cliff tops, and reads as rock. AshGrass is a speckled grey-brown ash ground and reads as scorched. **Chosen: 0x207.** A straight strip 34-36,46 running into the grass edge 33,46 reads as a trail; a diagonal (36,47 → 34,46) read as scattered squares.
- Side effects of MB_ASH_GRASS: field_tasks.c AshGrassPerStepCallback only runs where `setstepcallback STEP_CB_ASH` is set (Route113/scripts.inc:24 only); fldeff_cut.c:188/251/381 let CUT turn it into LavaField (resets on the next load because ON_LOAD re-places it).
- Current tiles 34,46 / 35,46 / 36,46 / 37,46-48: 0x001 General_Grass, MB_NORMAL, c0 e3 (map_scan). 37,49-51 are sand path 0x119/0x121/0x12a, c0 e3. 33,46 is tall grass 0x00D.

## (b) Entry edge and grass
- Route112 connections: Route111 `right`, offset -20 → Route 112 y = Route 111 y − 20. Route 112 x=39 is walkable on y=46-51 (y=52 at x=38-39 is wall); Route 111 x=0 walkable on y=66-71. A northern edge (Route 112 y=8-11) also meets Route 111, reached later (Fiery Path side), and gets no trigger.
- Route 112 land table (src/data/wild_encounters.json, MAP_ROUTE112): PINSIR_HOENN is slot 7 (5%), Lv21-22. The nearest grass patch to the entry is rows 43-46, x 25-33 (row 46: x 31-33). Larry (camper 29,49, FACE_DOWN, sight 3) does not see row 46 or the trigger column.
- Route 112 had no coord_events and no ON_LOAD script before C440 (only ON_TRANSITION: clearflag FLAG_FORCE_MIRAGE_TOWER_VISIBLE, setvar VAR_JAGGED_PASS_ASH_WEATHER 0).

## (c) Cry from a coord trigger
- Precedent: Route126 TheGathering (coord triggers gated VAR_TEMP_2, map.json:171-191) runs `playmoncry` + `waitmoncry` with no object. The harness `expectCry {species}` (C406, src/emulator/sound.ts) detects a cry start by the cry player's tone pointer.
- **Bug found:** src/sound.c PlayCryInternal does `species--` before SpeciesToCryId (pokemon.c:5846), so gSpeciesIdToCryId values are 0-based cry rows. Every cry_ids.h row written `= SPECIES_X` is one row late. Computed against sound/cry_tables.inc (gCryTable 399 rows): PINSIR_HOENN → Cry_Tauros, VULPIX_HOENN → Ninetales, NINETALES_HOENN → Jigglypuff, CORSOLA_HOENN → Remoraid, GROWLITHE_HOENN → Arcanine, ARCANINE_HOENN → Poliwag, HONCHKROW → Slowking, MAMOSWINE → Corsola, FARIGIRAF → Pineco, STANTLER_HOENN → Smeargle, GLIGAR_HOENN/GLISCOR_HOENN → Steelix, AMBIPOM → Sunkern, DEOXYS_HOENN → index 410, past gCryTable (reads gCryTable_Reverse). Rows naming a Hoenn base species are worse because a Hoenn species id is not its cry row: CARBINK (=NOSEPASS) → Corphish, TOXAPEX (=TENTACRUEL) → Geodude, LOTAD/LOMBRE/LUDICOLO_HOENN → Ralts/Kirlia/Gardevoir, SHROOMISH/BRELOOM_HOENN → Nosepass/Glalie, TREECKO/GROVYLE/SCEPTILE_HOENN → Marshtomp/Swampert/Pelipper, TORCHIC/COMBUSKEN/BLAZIKEN_HOENN → Wingull/Banette/Shuppet, MUDKIP/MARSHTOMP/SWAMPERT_HOENN → Lotad/Lombre/Ludicolo. 30 rows total. Numeric rows (WEAVILE 390, GIBLE 391, …) are correct. The appended rows 394-398 (Corsola, Growlithe, Arcanine, Dusclops, Murkrow) look meant for these forms but nothing points at them.
- The harness cannot see this: `cryToneAddresses` uses the same gSpeciesIdToCryId lookup, so `expectCry SPECIES_PINSIR_HOENN` passes on the Tauros tone. Proof for C440: `expectCry SPECIES_PINSIR` (Kanto, direct row 126) only passes once the row is fixed.

## (d) "Seen" check
`setvar VAR_0x8004, SPECIES_PINSIR_HOENN` + `specialvar VAR_RESULT, ScriptCheckPokedexSeen` (data/specials.inc:541; src/script_pokemon_util.c ScriptCheckPokedexSeen converts the species with SpeciesToNationalPokedexNum, so no dex number is written in script). Precedent: MeteorFalls_1F_1R ColonyResearcherRevisit (BAGON_HOENN). NATIONAL_DEX_PINSIR_HOENN exists (include/constants/pokedex.h). Playtest scenario `caught: [...]` marks seen + caught.

## (e) Free VAR_TEMP
Route112/scripts.inc uses no VAR_TEMP_*; no Route 112 script in data/scripts/ does either. VAR_TEMP_1 is free (cleared by ClearTempFieldEventData on map load). Sootopolis gym's ice table in field_tasks.c touches VAR_TEMP_1-8 only on that map.

## Harness gaps for C440
No `expectNoCry` (playtest 2) and no `expectMetatile` (playtest 4) step exists; C440 adds them in src/emulator/ with unit tests, or falls back to a screenshot for 4.

## As built C440 (build SUCCESS; 3 of 4 v3.21 playtests PASS, the trail one FAILS)
- **Cry fix**: 30 cry_ids.h rows corrected; `make check_cry_ids` (scripts/check_cry_ids.cjs, `--selftest`, in check_all; planted `PINSIR_HOENN = SPECIES_PINSIR` → FAIL R1). baseSpeciesCry in 18 species configs now written as a 0-based row (`SPECIES_X - 1`). DEOXYS_HOENN plays the real Deoxys cry (it read past gCryTable), which shifted RNG before sky-pillar-top-cosmic-arrival-releases' escape roll: pinned with seedRng 1.
- **Beat**: Route112 coord events 37,46-51 (VAR_TEMP_1 0) → Route112_EventScript_WarmGrass (setvar first, ScriptCheckPokedexSeen, lockall/delay 30/cry/waitmoncry/delay 20/releaseall). Measured: framesToControl 90, 0 boxes, sound "CRY SPECIES_PINSIR".
- **Harness**: `markCries` + `expectNoCry {sinceMark, species?, frames?}`, `expectMetatile {x, y, id}` (reads gBackupMapLayout RAM).
- **Playtests**: -cry PASS, -seen PASS (no cry, VAR_TEMP_1 = 1, never stopped), -reenter PASS (cry on each entry), **-tiles FAIL** step 8: "expectMetatile 34,46: metatile 0x1, expected 0x207".
- **Why -tiles fails (engine, vanilla)**: CameraMove (src/fieldmap.c:649) calls SaveMapView on the OLD map, then LoadMapFromCameraTransition (InitMap → ON_LOAD setmetatile runs), then `MoveMapViewToBackup(direction)` pastes the saved 15×14 view (player x-7..x+7, y-7..y+6) back over the new grid. Entering at 39,46-51 puts 34-36,46 inside that window, so the trail is erased on every Route 111 walk-in, the beat's main path. A warped boot onto Route 112 shows 0x207 (verified by direct RAM read). Screenshot artifacts/pt-b/route112-warm-grass-tiles/trail-from-37-51.png shows no ash.
- **Fix for C441 (pick one)**: (1) bake 0x207 into data/layouts/Route112/map.bin at the 3 tiles (the trail is ungated, so ON_LOAD is unneeded; also correct in Route 111's connection strip) and delete Route112_OnLoad; or (2) move the trail outside every entry's window. (1) is preferred. Re-run route112-warm-grass-tiles.
