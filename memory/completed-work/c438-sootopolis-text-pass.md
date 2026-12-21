# C438: seedRng rebuilt + Sootopolis text pass (Steven-to-cave, Wallace ceremony re-landed)

## Harness (src/emulator/)
- `playtest.ts`: step `{ "seedRng": <u32> }` (zod int 0..0xFFFFFFFF) writes the value little-endian to `gRngValue` (`s.write(s.symbols.address("gRngValue"), …)`) and pushes `seedMarker(n)` = `[seed N]` (`SEED_MARK`) onto battleLog. `summarizeBattles` gives each battle `seed` = the last marker before its first "What will"; the key is **absent when unseeded** (not null), so the C397 byte-identical summary guard and every old report stay unchanged. A later unseeded battle in the same test inherits the seed (it is deterministic anyway: everything after a seed is fixed).
- `ArrivalSummary.pages` = `countPages(boxTexts)` (exported, pure): per box, `text.split("\n\n").length` (decodeGameText writes `\p` as "\n\n"; verified in charmap.ts).
- `playtest.test.ts`: schema accept 0/1/0xFFFFFFFF, reject -1/1.5/2^32/"1"; marker text; per-battle seed attribution incl. a mid-battle seed going to the next battle; countPages 0/1/3/sum. Arrival toEqual gained `pages: 0`.
- Not done (C439): `--seed` CLI override, uniqueFiles dedupe.

## Planted proof (temp copies in /tmp, not committed)
fortree-charm-keeper-worn-party with `seedRng` before its first battleTurns: seed 1 twice → same battleLog hash; seed 2 → different log (7954 vs 7294 frames). Decisive one: seed 1 with `wait 37` prepended → **byte-identical battleLog** to seed 1 (frames 7331 = 7294+37). Unseeded, the same 37-frame shift turned a 3-turn win into 4 turns.

## Playtests seeded (placement: after `waitForBattleText "What will"` / expectBattle / screenshot, right before battleTurns)
rc-u-4-sootopolis (Wallace), rc-u-5-victory-road (WALLY), victory-road-wally-masher-loses (WALLY): all `seedRng 1`, the first seed tried; all gave the expected outcome, so no fallback seed was needed.

## Sootopolis text
- `data/maps/SootopolisCity/scripts.inc` StevenLeadPlayerCaveOfOrigin: `delay 48` before his box (the held silence), DoesThisMakeYourFearPokemon msgbox + closemessage deleted, post-walk `delay 120` → 60, HereWereAreHelpWallace msgbox + closemessage deleted. Text_InvolvedWithCrisisComeWithMe → 2 pages ("STEVEN: Those POKéMON fighting… / GROUDON… And KYOGRE…" ¶ "…{PLAYER}{KUN}. / Come with me, please."). Both orphaned text labels deleted (grep: no other reference). KnowWhatsNeededToHelpHim kept (StevenHelpWallace). No movement/flag/var touched.
- `data/maps/SootopolisCity_Gym_1F/scripts.inc`: the C436 trim re-applied verbatim: ExplainRainBadgeTakeThis 3 pages → 1 ("With the RAIN BADGE, you may / scale any WATERFALL. And this…"); GiveWaterPulse lost its ExplainWaterPulse msgbox (GiveWaterPulse2, the bag-full retry, keeps it); JuanDefeated ends `delay 30` → `msgbox SootopolisCity_Gym_1F_Text_WallaceSummit` → closemessage → setflag FLAG_ENABLE_JUAN_MATCH_CALL. New label Text_WallaceSummit after JuanPostBattle.
- rc-u-4: Steven expectText → ["GROUDON… And KYOGRE…", "Come with me, please."]; after wallace-after: expectText "Show him what you've seen." and expectFlag FLAG_RECEIVED_TM_WATER_PULSE added (FLAG_BADGE08_GET, VAR_SOOTOPOLIS_CITY_STATE 6 already there).

## Results (seed 1; baseline = seeded, before the text edit)
| | baseline | after |
|---|---|---|
| steven-leads-to-cave | 3 boxes / 14 pages / 3932f | **1 box / 2 pages / 2080f** (−1852f) |
| wallace-after | 6 boxes / 10 pages / 2711f | **6 boxes / 6 pages / 1838f** |
| Wallace (rc-u-4) | WIN 10t, 1 faint (MILOTIC/ICE BEAM), 5 foe | identical |
| WALLY (rc-u-5) | WIN 10t, 2 faints (GLALIE/ICE BEAM, TENTACRUEL/SURF) | identical |
| DAX / EDGAR (rc-u-5) | WIN 4t/1, WIN 7t/0 | identical |
| WALLY masher | LOSS 14t, 4 faints to 3 | identical |
- S1 PASS: 1 box, 2 pages, last line "Come with me, please.", saves 1852f (≥700); rc-u-4 still reaches CAVE_OF_ORIGIN_ENTRANCE 9,20 with FLAG_STEVEN_GUIDES_TO_CAVE_OF_ORIGIN. 2080f is mostly the scripted walk (the old <1816f target is retired for this scene).
- S2 PASS: sootopolis-from-cave and evening-old-man arrivals still 0 boxes; old man reached.
- W1: last box "The one at the summit waits. / Show him what you've seen." PASS; pages 6 = T&L's 6 (MISS accepted); 2711 → 1838 PASS (matches C436's lost run exactly).
- W2 PASS: FLAG_BADGE08_GET, FLAG_RECEIVED_TM_WATER_PULSE, VAR_SOOTOPOLIS_CITY_STATE 6.
- R1 PASS: every seeded battle identical while rc-u-4 lost 2227 frames upstream of WALLY.
