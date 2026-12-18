# C432: Saga step order (Q2) + carried-save segments

Infrastructure cycle, no ROM gameplay change. Build OK, suite 303/303, vitest 594/594, `make gate` EXIT 0.

## check_quest_chain Q2 (tech-debt 429b, first half)
- Files: scripts/check_quest_chain.cjs (+~280 lines), scripts/data/quest_chains.json (`"after"` on steps, `hof-respawn` cases), 3 new fixtures in scripts/data/quest_chain_fixtures/ (beat-hooh-then-hof-then-catch, caught-groudon-beat-kyogre-caught-sky, rayquaza-before-kyogre-door).
- **Q2a** no state assumes a gate only its own or a later step produces. **Q2b** each step is locked when its `after` predecessor's gate is unproduced, on EVERY path (walker `anyPath: true`, MAX_VISITS_ANY 1,000,000; models coord/object triggers). **Q2c** every Birch lab step carries a Hall-of-Fame HO-OH respawn case (FLAG_DEFEATED_HO_OH cleared after the Stirring started).
- Found while writing it: Dewford tides and Birch lab steps share entries, so "locked" means the predecessor path, not "the script never runs". One step opens early **by design**: sky-pillar-top-shows-rayquaza (Rayquaza on the summit before the Kyogre door is allowed; recorded in the chain, not a bug).
- Selftest 37 cases; planted out-of-order fixture fails. Run time ~6.5 s.

## Birch after a caught returned HO-OH
- playtests/birch-hooh-caught-after-hof.json: beat HO-OH → Stirring → Hall of Fame (clears FLAG_DEFEATED_HO_OH) → catch the returned HO-OH. Birch keeps the Primal reminder; no "You faced it down." replay. **Already correct; no script change.**

## Harness (src/emulator/, pokeemerald/include/playtest.h + src/playtest.c)
- `saveSegment` step / top-level `fromSegment` (segments.ts + segments.test.ts new; run-playtests.ts orders producers before consumers, `--filter` pulls producers; session.ts saves state + copies the patched ROM, refuses unless overworld + script idle). Savestate + ROM copy, not a .sav (states load only on the same ROM bytes).
- `expectPartyCount`, `expectBallCount` (bag quantity ^ encryptionKey). New layout entry PLAYTEST_LAYOUT_SAVEBLOCK2_ENCRYPTION_KEY (index 25), appended without a version bump; key is at 0xB8, NOT global.h's /*0xAC*/ comment.
- Proof chain: playtests/segment-proof-1-route102-catch.json (real catch, saveSegment "proof-route102") → segment-proof-2-carried.json (party 2, 4 Master Balls, walk across the connection into Oldale). First attempt failed on Oldale's VAR_OLDALE_TOWN_STATE 0 trigger; fixed in the producer's scenario (state 1).
- playtests/README.md "Carried saves" section; facts in codebase-facts/harness.md.

## Memory side
creative 393 retired (would explain the lantern, I3); 424 parked (postgame closed); new creative 432 (RC-walk tone seams), tech-debt 432 (Q3 walk-in field + phantom-pointer rule).
