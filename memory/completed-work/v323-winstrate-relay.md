# v3.23 "Winstrate relay" + parallel playtest suite (C444)

Vision, hypothesis, miss condition, rules: strategy-notes.md "v3.23 Winstrate relay". Suite design and numbers: codebase-facts/harness.md "Parallel suite".

## Relay (data/maps/Route111/scripts.inc)
- `Route111_EventScript_BattleWinstrates`: intro → battle → `WinstrateGoesHome` → Inside line → next relative out. Order Victor, Victoria, Vivi, Vicky.
- `Route111_EventScript_WinstrateGoesHome` / `_WinstrateComesOut` take the relative in VAR_0x8008. Set it right before each call; it is not kept through a battle.
- The door is shut and the speaker's object removed before every Inside line. `delay 24` before Victoria and Vivi, `delay 120` before Vicky.
- Vicky has her own exit (`Route111_Movement_VickyExitHouse`, walk_slow_down).
- Labels `_VictorInside`, `_VictoriaInside`, `_ViviInside`, `_VickyInside` replace the four `_PostBattle` labels. Removed `Route111_Movement_WaitForNextWinstrate`.
- `Route111_Text_WinstrateFamilyDestroyedMe` (man wandering at 20,114) now warns about the family. It replaced an earlier hack line about MAGMA and AQUA there.
- `Route111_WinstrateFamilysHouse/scripts.inc`: Vivi's `Text_StrongerFamilyMembers`. Victor and Vicky still mention the grandson (Vito).
- Not touched: parties, trainers.h, map.json, flags, C code, the four in-battle Defeat texts, BattleOurFamily, IsThatSo.

## Facts found
- 12,114 and 14,114 are both solid, so 13,115 is the only tile the player can talk to Victor from. The planned `route111-winstrate-from-side` playtest is impossible and was not written. `face_player` in the two exit movements therefore changes nothing today; it only matters if the map opens up.
- Losing mid-relay resets the family through OnTransition (`SetWinstratesNotDefeated` while TRAINER_VICKY is unbeaten).

## Playtests (4)
route111-winstrate-relay (all four battles, every line in order, nobody out during each Inside line or 110 frames into the silence, house, reload) · -decline · -loss-resets (MEMENTO loss to Victoria) · -warning-man (seedRng before the warp keeps the wanderer on 20,114).
Screenshots reviewed C444: victor-inside, vivi-inside, silence-before-vicky, vicky-on-the-step, vivi-at-the-table.

## Harness files
src/emulator/pool.ts + pool.test.ts (new), workers.ts (new), run-playtests.ts, playtests/README.md.
