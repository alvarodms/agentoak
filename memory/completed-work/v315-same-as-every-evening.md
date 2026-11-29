# v3.15 "Same as every evening" (C406 spec+build): as built

Design, gate, hypothesis, E1-E6 verdict: [../strategy-notes.md](../strategy-notes.md) "v3.15". First beat applied with `scripts/new_beat.cjs` (C405 scaffolder; mechanism in [../codebase-facts/lints.md](../codebase-facts/lints.md) "new_beat scaffolder").

## C406 files
- `pokeemerald/scripts/new_beat.cjs`: rule **R-EXIT** (`exitHazard(lines, ot)`, exported with `onTransition`), optional config key **`layouts`**, `moveElement` + `restorePositions` in `parity()`, selftest plants 7-9 (layouts) + 3 R-EXIT plants.
- `pokeemerald/scripts/check_beats.cjs`: `walkLabels` also returns `stops` (Map label → the command that ended its body: end/return/goto/…, 'fall-through', 'eof') and edges carry the command (`[from, to, cmd]`). Existing callers read only `[from, to]`; check_beats selftest still 26 plants.
- `pokeemerald/scripts/map_scan.cjs`: `--layout LAYOUT_X` (tiles from another layout, markers still from the map); selftest 18/18 (+2: unknown layout refused, Sootopolis legends layout reads a different map.bin).
- `pokeemerald/scripts/beat_configs/v315-same-as-every-evening.json` (**new**).
- `pokeemerald/data/maps/SootopolisCity/map.json`: objects LOCALID_SOOTOPOLIS_EVENING_MAN (OLD_MAN 18,33 e3 WALK_SLOWLY_IN_PLACE_LEFT, FLAG_TEMP_1) and LOCALID_SOOTOPOLIS_EVENING_AZUMARILL (AZUMARILL 17,33 e3 FACE_RIGHT, FLAG_TEMP_2), both script SootopolisCity_EventScript_EveningBrush. Written by new_beat.
- `pokeemerald/data/maps/SootopolisCity/scripts.inc`: `call SootopolisCity_EventScript_EveningBeatSetup` as the first line of SootopolisCity_OnTransition (before `setflag FLAG_VISITED_SOOTOPOLIS_CITY`); EveningBeatSetup/Hide after `@ new_beat:v315-same-as-every-evening`; EveningBrush (lock, msgbox, closemessage, playmoncry SPECIES_AZUMARILL CRY_MODE_NORMAL, waitmoncry, release; no faceplayer); SootopolisCity_Text_EveningBrush "Same as every evening.\nHold still, now." (117px widest).
- `pokeemerald/scripts/beats.json`: row v315-same-as-every-evening (written by new_beat). `scripts/lib/beats.cjs`: MIN_ROWS 25 → 26.
- `pokeemerald/Makefile`: `check_new_beat` also runs `--parity` on the v3.15 config.
- `src/emulator/sound.ts` (`sampleCryPlayers`, `findCryStart`, `cryId`, `cryToneAddresses`), `src/emulator/playtest.ts` (step `expectCry {species, maxFrames?}`; `[cry:` markers kept out of messageBoxes), `src/emulator/session.ts` (`crySamples` baseline at boot), `src/emulator/sound.test.ts` (+6 tests), `pokeemerald/playtests/README.md` row.
- 5 playtests: sootopolis-evening-crisis / -ungated / -after-sky / -state4 / -state4-gate.

## Tile decision (C406 procedure)
Scored by a one-off script on both layouts: tileAt + tileProblems at 20,37's elevation (e3); no object/warp/coord/bg/setobjectxyperm on M or P; Chebyshev > 1 from Steven 20,36, Boy2 19,37, Black Belt 17,40, Girl 14,42, Maniac 17,44, Crater Elder 13,30, Kiri 13,43/13,48, Man 26,4; interaction tile walkable and tile-connected to 20,37; nothing on a traced movement path; |x-20| ≤ 7 and 33 ≤ y ≤ 41.
Traced paths (start from the calling script): StevenStartWalk from 20,36 (20,36→20,33→21,33→21,22→20,22→20,18→16,18→16,7); PlayerStartWalkWest from 21,36 and North from 20,37 (same route to 16,8); StevenWalkToCaveOfOrigin / PlayerWalkToCaveOfOrigin (16,7 / 16,8 → … → 31,19 / 29,21); ExpertMoveAside 31,18→30,18; StevenArriveCaveEntrance, PlayerArriveCaveEntrance, PlayerEnterCaveOfOrigin (31,16-32,18); PlayerApproachLegendaries / …Down from the dive emerge tile 29,53 (setdivewarp in Underwater_SootopolisCity) → 29,49 / 29,57. None touches x ≤ 19 at y 32-34.
Rejected listed candidates (M / P = M-1):
- 15,35: P 14,35 collision 1 (both layouts); interaction 16,35 collision 1.
- 14,35: M collision 1; interaction 15,35 not connected (15,35-37 is a walled pocket).
- 15,34: M and P collision 1.
- 14,36: M collision 1; interaction 15,36 not connected.
- 16,35: M collision 1; interaction 17,35 collision 1.
- 13,36: P 12,36 outside the view box (|x-20| = 8); interaction 14,36 collision 1.
Row scan x11-18 y33-38: 11,33 / 12,33 out of view (and 10,33 a wall); 13,33 P 12,33 out of view; 14,33 interaction 15,33 a wall; 15,33 / 16,33 M or P a wall; 17,33 P 16,33 a wall; **18,33 first PASS** (17,34 and 18,34 also pass; not used). Extra talk tiles 18,32 (down) and 18,34 (up) pass criterion c, so the row lists 19,33 left, 18,32 down, 18,34 up.
Reachability note: with objects counted, 20,37 is sealed by Steven 20,36 and BOY_2 19,37 (the vanilla player surfs to it), so a BFS from 20,37 to 19,33 finds no route; the playtests `warp` to 19,34 and walk up. A real player reaches 19,33 from the north (Steven's guide walk passes 20,33-20,35).
No live tile differs in walkability between LAYOUT_SOOTOPOLIS_CITY and _LEGENDS_BATTLE (whole-map scan: they differ only in water type, MB_POND_WATER vs MB_OCEAN_WATER), so `layouts` refuses nothing here; plants 8-9 prove the refusals with real layouts of other maps.

## Proofs (C406)
- `make check_new_beat`: plants 1-9 refused (7 `layouts: LAYOUT_NOPE is not in data/layouts/layouts.json`; 8 `in LAYOUT_ROUTE104: collision 1 (metatile 0x1EC)`; 9 `elevation differs between layouts (LAYOUT_MOSSDEEP_CITY e5, LAYOUT_LILYCOVE_CITY e3)`); R-EXIT plants on a stripped v3.14 tree: (a) `call_if_eq … SelftestExit -> end`, (b) `goto_if_set … SelftestSkip`, (c) `call … SelftestDeep -> goto_if_set … SelftestDeepEnd -> end`; each puts the call on the top line, reruns all SKIP, and refuses a call placed below the hazard line; v3.14 and v3.15 parity OK; lint-todos OK.
- Live scan (one-off): 180 OnTransitions, 32 with an R-EXIT hazard, among them Route128 (goto_if_set), MossdeepCity_SpaceCenter_1F (goto_if_eq) and SootopolisCity (`call_if_eq SootopolisCity_EventScript_SetExitCaveOfOriginObjPos -> end`). MossdeepCity_OnTransition has none, so v3.14's before-`end` call is still right and its parity is unchanged.
- Parity finding: v3.14 parity broke once v3.15's row followed it in beats.json (regeneration appends). `parity()` now moves the regenerated objects/row back to their live index before the byte compare and says so in its output.
- `--live` output: the call line reads `ADDED … call SootopolisCity_EventScript_EveningBeatSetup at the top of SootopolisCity_OnTransition (R-EXIT: SootopolisCity_OnTransition -> call_if_eq SootopolisCity_EventScript_SetExitCaveOfOriginObjPos -> end)`. A rerun on the `--out` copy while the text was still a stub refused (`conflict … text SootopolisCity_Text_EveningBrush`); after the real line, every block is SKIP.
- **Cry: expectCry, not static.** First attempt read `gPokemonCrySongs[i].tone` and saw nothing: waitmoncry's IsCryFinished calls ClearPokemonCrySongs (src/main.c:440) when the cry ends. The step reads the player's own `tone` (struct MusicPlayerInfo +0x30, set by MPlayStart) instead: crisis run `[cry: SPECIES_AZUMARILL …]`, tone 0x086C39BC = gCryTable + 183×12. A copy expecting SPECIES_MARILL failed ("did not start within 240 frames"), then was deleted.
- Screenshots (artifacts/playtests/sootopolis-evening-crisis/): before-box-1 at 20,37 after `wait 240` shows the man and AZUMARILL on row 33 plus BLACK_BELT facing right; without the wait the map-name popup hides row 33. after-box: the man faces left toward the AZUMARILL, with his back to the player on 19,33. OLD_MAN and AZUMARILL palettes are correct, so no Skitty swap.
- check_text_width 117px; escape grep 0; D1 grep 0; `make -k check_all` green; suite 172/172; `npm test` 549/549; `npm run build:check` clean.

## Index row
- **Cycles**: **406** · **Files**: SootopolisCity map.json + scripts.inc, scripts/beats.json + lib/beats.cjs (MIN_ROWS 26), scripts/new_beat.cjs, scripts/check_beats.cjs (walkLabels stops/cmd), scripts/map_scan.cjs (--layout), scripts/beat_configs/v315-same-as-every-evening.json (new), Makefile check_new_beat, src/emulator sound.ts/playtest.ts/session.ts/sound.test.ts (expectCry), playtests/README.md, 5 sootopolis-evening-* playtests
