# C447 duo-battle experiment (creative 417, tech-debt 446): CLOSED, nothing shipped

Question: in a double, will Maxie's Pokémon use EARTHQUAKE and hit Archie's Pokémon beside it, with nothing scripted? Criteria were written before any run. All of it ran in a throwaway copy of the repo, since deleted. Seeds 1-3, `seedRng` right before `battleTurns`, no extra waits, player level 66 SWAMPERT + GARDEVOIR (then METAGROSS, ARCANINE), slot 1, aimed at Maxie's side.

## Part 2, AI probe: PASS with set B only
Order NIDOKING 67, WAILORD 64, CAMERUPT 70, CROBAT 66, all `.iv = 200`.

| NIDOKING's moves | Turn 1 on seeds 1 / 2 / 3 | WAILORD HP (306 full) |
|---|---|---|
| Set A: EARTHQUAKE, SLUDGE_BOMB, ICE_BEAM, THUNDERBOLT | SLUDGE BOMB on all three, fell before any EARTHQUAKE | not hit |
| Set B: EARTHQUAKE, SNORE, SLEEP_TALK, nothing | EARTHQUAKE on all three | 162 / 154 / 169 |
| Control: set A beside CROBAT (seed 1 only) | EARTHQUAKE | n/a |

- Bars: P1 EARTHQUAKE by turn 2 on 3 of 3 seeds, P2 WAILORD survives it, P3 the drop is obvious in a screenshot that was opened. All met.
- The control fits the AI rule: beside a flyer it picks EARTHQUAKE even with set A's other attacks.
- Screenshots need waits, and waits reroll the hit: with them seed 1 left WAILORD on 11 HP. A high critical hit could knock it out from full HP (not seen on the measured seeds).

## Part 3, duo battle: S7 FAILS
Maxie: NIDOKING 67 (set B), WEEZING 64, CAMERUPT 70. Archie: WAILORD 64, MANTINE 65, CROBAT 66. One implementation, no fix rounds (S7 is about who falls first, not a bug).

| Id | Bar | Result |
|---|---|---|
| S1 | a win returns control on Mt. Chimney | PASS (seed 1, 7 turns, both trainer flags set) |
| S2 | a loss whites out normally | PASS (neither flag set) |
| S3 | faint + replacement on every side, no hang | PASS |
| S4 | one usable Pokémon is refused, control back | PASS for a one-mon party; a second, fainted mon was not tested |
| S5 | a single battle straight after is clean | PASS (BEAUTY MELISSA: opponent B = 0, only her flag set) |
| S6 | EARTHQUAKE knocks out at most one of Archie's three | PASS (none, either target) |
| S7 | after WAILORD falls, EARTHQUAKE beside a flyer on 2 of 3 seeds | **FAIL, 0 of 3** |

| Target | WAILORD after the turn-1 EARTHQUAKE | Outcome, seeds 1 / 2 / 3 | S7 turn seen |
|---|---|---|---|
| Maxie's side (judged) | 118 / 122 / 135 | win in 7 / 6 / 9 turns | 0 of 3: his last mon falls before WAILORD |
| Archie's side (recorded only) | 126 / 134 / 135 | loss in 3 / 5 / 4 turns | 3 of 3, all on turn 2 |

- **The plan named no target.** The rule "Maxie's side is judged" was written down before the first run. **Reflection ruling (C447): it stands and 417 stays closed**; going for Maxie first is ordinary play.
- WAILORD also has EARTHQUAKE and knocked out Maxie's CAMERUPT with it (Maxie's side, seed 2, turn 2).
- Set B NIDOKING is weak: a level 100 party beats it before it acts, so the joke never shows.

## The engine path works: source to reuse
Who clears `gTrainerBattleOpponent_B`: only `ResetTrainerOpponentIds` (trainer_see.c:222/230), when a trainer *spots* the player. A trainer the player talks to keeps the old value, and `SetBattledTrainersFlags` then sets that trainer's flag too. So any scripted duo must clear it when the battle ends, win or lose; the wrapper callback below does.

In src/battle_setup.c, before `CB2_EndRematchBattle` (prototype in include/battle_setup.h, `def_special BattleSetup_StartDuoTrainerBattle` in data/specials.inc):
```c
static void CB2_EndDuoTrainerBattle(void)
{
    CB2_EndTrainerBattle();
    gTrainerBattleOpponent_B = 0;
}

// One player against two trainers from a script: VAR_0x8004 = trainer A (left), VAR_0x8005 = trainer B (right).
// Each brings only the first three Pokémon of their party. Check HasEnoughMonsForDoubleBattle first; waitstate after.
void BattleSetup_StartDuoTrainerBattle(void)
{
    gApproachingTrainerId = 0;
    InitTrainerBattleVariables();
    gApproachingTrainerId = 1;
    InitTrainerBattleVariables();
    gApproachingTrainerId = 0;
    gTrainerBattleOpponent_A = gSpecialVar_0x8004;
    gTrainerBattleOpponent_B = gSpecialVar_0x8005;
    gNoOfApproachingTrainers = 2;
    BattleSetup_StartTrainerBattle();
    gMain.savedCallback = CB2_EndDuoTrainerBattle;
}
```
```
MtChimney_EventScript_MaxieReckoning::
	lock
	faceplayer
	special HasEnoughMonsForDoubleBattle
	goto_if_ne VAR_RESULT, PLAYER_HAS_TWO_USABLE_MONS, MtChimney_EventScript_MaxieReckoningDecline
	setvar VAR_0x8004, TRAINER_MAXIE_RECKONING
	setvar VAR_0x8005, TRAINER_ARCHIE_RECKONING
	special BattleSetup_StartDuoTrainerBattle
	waitstate
	release
	end
```
The winning message is "X and Y were defeated!", so a playtest waits for `defeated`, not `You defeated`.
