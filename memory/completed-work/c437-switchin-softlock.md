# C437: FEY FLAME / UNDERTOW switch-in softlock fix (re-landing C436's lost fix)

C436 found the softlock and described a fix, then crashed on the CLI timeout before any source change was committed ([c436-league-seeded-check.md](c436-league-seeded-check.md)). C437 landed it and added two guard playtests.

## Files
- `pokeemerald/include/battle.h` <!-- artifact: grep:switchInMsgShown@include/battle.h -->: struct SpecialStatus gains `u32 switchInMsgShown:1;` after `focusBanded`.
- `pokeemerald/src/battle_util.c` <!-- artifact: grep:switchInMsgShown@src/battle_util.c -->: in AbilityBattleEffects ABILITYEFFECT_ON_SWITCHIN, the ABILITY_FEY_FLAME and ABILITY_UNDERTOW cases push their script only when `!gSpecialStatuses[battler].switchInMsgShown`, and set it (INTIMIDATE pattern). SpecialStatusesClear (HandleAction_ActionFinished; after the first-turn events) resets it, so a later fresh switch-in prints once again.
- `src/emulator/playtest.ts` <!-- artifact: grep:export const missingTexts@repo:src/emulator/playtest.ts -->: `battleSwitch` gained `expect` (strings that must show in some message of the switch turn; checked when the next "What will" arrives) via the exported helper `missingTexts`. Needed because `expectText` never sees battle text and battleSwitch taps through the ability message itself. Unit test in `playtest.test.ts` ("missingTexts (battleSwitch expect, C437)"). README row updated (also documents that slots follow the menu order at the time: after a switch, the incoming mon is slot 1 and the outgoing one takes its old slot).
- Playtests <!-- artifact: playtests/switchin-ability-one-shot-switch.json; playtests/switchin-ability-one-shot-faint.json -->:
  - `switchin-ability-one-shot-switch`: Shoal Cave titan MUDKIP_HOENN den (18,7 face up). SALAMENCE → battleSwitch 2 (SWAMPERT_HOENN, expect "UNDERTOW") → battleSwitch 3 (BLAZIKEN_HOENN, expect "FEY FLAME") → "What will".
  - `switchin-ability-one-shot-faint`: MAGIKARP Lv5 at 1% HP, battleTurns move 1 `replace` until ["fainted", "UNDERTOW"], then a fresh "What will". This is the faint-replacement path that Steven's Champion fight uses.

## Results
- Fixed ROM: both PASS (3905f / 5195f).
- Unguarded battle_util.c (HEAD's), rebuilt: both FAIL. Switch: "switch turn still running after 3600 frames; seen [... UNDERTOW stirs below the surface! ...]". Faint: "never showed 'What will'; last 'SWAMPERT's UNDERTOW stirs…'". The tests catch the softlock.
- wallace-gym8-full still PASSES. `npm run build:check` and `npm test` (613) are green. The full suite was not run (time budget); the runner replays it.
