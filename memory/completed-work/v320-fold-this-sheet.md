# v3.20 "Fold this sheet" (C430): the post-saga breather

Creative 427-428 (Creative Visionary seed C428), roadmap row 430. Shipped C430.

## Hypothesis (reconstructed: the C430 brief had none; no miss signal was written before building)
Verbatim from the C430 brief: once Rayquaza is caught or beaten and the Lati TV / S.S. Ticket home event is over, Mom is out in the Littleroot yard by the washing. She can be seen from the fly landing, says one plain box ("Help me fold this sheet?"), quietly keeps the home heal and never mentions the saga. Game Designer caution (creative 427-428): "the saga already ends on three quiet notes, so the breather should feel warm and lived-in, like company, not more stillness." **Miss condition:** the player reads her as a heal station, or as a saga epilogue. The C428 seed line "Funny, after all that rain." was dropped because it names the saga, which I10 now forbids.

## Gate (data/maps/LittlerootTown/scripts.inc)
- `LittlerootTown_OnTransition` calls `LittlerootTown_EventScript_TrySetupLaundry` immediately before `goto_if_set FLAG_SYS_GAME_CLEAR, …ShowPostgameRival`. That is after the houses-state 4→5 lines, so the exit after the Lati TV event already counts.
- TrySetupLaundry: `goto_if_lt VAR_LITTLEROOT_HOUSES_STATE_BRENDAN, 5` → LaundryNotYet (return). Then FLAG_CAUGHT_RAYQUAZA_GUARDIAN **or** FLAG_DEFEATED_RAYQUAZA_GUARDIAN → SetupLaundry. Only `SetExitedHouseAfterLatiSSTicketEvent` sets the houses vars to 5, and it sets both together (grep C430), so BRENDAN alone covers both genders.
- SetupLaundry: clears FLAG_HIDE_LITTLEROOT_TOWN_MOM_OUTSIDE and sets FLAG_HIDE_LITTLEROOT_TOWN_BRENDANS_HOUSE_MOM + _MAYS_HOUSE_MOM, which hide the indoor player's Mom in both houses. The rival moms use their own _RIVAL_MOM flags and are untouched. It also sets MOVEMENT_TYPE_FACE_DOWN_AND_LEFT and `setobjectxyperm` by gender.
- No new flag, no setweather, no setmetatile, no ON_FRAME and no coord trigger. Everything is re-applied on every Littleroot transition, so the beat is permanent.

## Positions (no fallback needed)
- **Male 3,10, female 12,10**: the truck-exit tiles of the intro (InsideOfTruck setdynamicwarp), beside the old truck spots 2,10 / 11,10. Both are c0 e3 MB_NORMAL and reachable on foot from the Route 101 entrance 10,1 (`map_scan LittlerootTown … --reachable-from 10,1`). They are not the Johto dex-upgrade tiles 5,10 / 6,10 / 13,10 / 14,10.
- Seen from the fly landing: 12,10 is two tiles from 14,9 (screenshot `mom-in-the-yard`). 3,10 is two tiles from 5,9.
- Talk spots: 4,10 facing left (male, used by the playtest), 3,9 / 3,11, 12,9 / 12,11.

## Talk (LittlerootTown_EventScript_Mom → MomLaundry)
- The first line of LittlerootTown_EventScript_Mom, before `lock`, is `goto_if_ge VAR_LITTLEROOT_TOWN_STATE, 4, LittlerootTown_EventScript_MomLaundry`, so she can never re-give the Running Shoes.
- MomLaundry runs lock, faceplayer, one msgbox `LittlerootTown_Text_MomFoldThisSheet` ("MOM: Oh, good timing!\nHelp me fold this sheet?"), closemessage, `LittlerootTown_Movement_MomFoldSheet` (walk_in_place_faster left/right/left), `special HealPlayerParty`, `incrementgamestat GAME_STAT_RESTED_AT_HOME`, then release.
- **Silent heal by design**: no Common_EventScript_OutOfCenterPartyHeal, so no fade and no jingle. No item, no flag and no sound. Talking again gives the identical result.

## Retired on purpose
- **The indoor "your eyes…" witness line** (PlayersHouse_1F_EventScript_MomWitness, Text_MomChangedTrainer) is retired once the laundry beat is active, because the indoor Mom is hidden. Before Rayquaza it still plays (littleroot-laundry-not-before-sky). players_house.inc and the house map.json files were NOT edited.

## Guards
- **check_intent I10**: the line has no saga words; MomLaundry has one msgbox and no setweather/playfanfare/giveitem; TrySetupLaundry reads both Rayquaza flags. 4 selftest plants. Planted "Rain soon." → `FAIL I10 … says "Rain"` + `Error 1`; reverted → `I1-I10: 10 invariants OK`.
- **check_quest_chain** step 16 `littleroot-laundry`: entry `LittlerootTown LittlerootTown_OnTransition` (a called label is not Q1a-legal), gate `{"clear": "FLAG_HIDE_LITTLEROOT_TOWN_MOM_OUTSIDE"}`, state game clear + houses 5 + town state 4, with a caught case and a beaten case (Q1c). To pass, the walker had to learn `checkplayergender` = MALE|FEMALE: vanilla Common_EventScript_SetupRivalGfxId ends on "neither". It gained 4 synthetic cases and fixtures c430-littleroot-laundry-current (pass) / -caught-only (fails case 2). Deleting the DEFEATED line from the live file fails case 2.
- **beats.json** row 30 `v320-fold-this-sheet` (hand-registered: new_beat.cjs only spawns new FLAG_TEMP objects with all-of gates). MIN_ROWS 30. check_beats B5b now accepts an `expectPlayer` arrival (walk-in) and B2 validates `gate.anyFlag`, with a selftest walk-in fixture that fails without the change.

## Playtests (all pass C430)
- `littleroot-laundry-defeated-walk-in`: male, beaten, lead at 50% HP. Walks from Route 101 10,17 into Littleroot 10,0 and then to 4,10. Mom is at 3,10. Checks one box, no rain/sky/RAYQUAZA, `expectPartyHp` full, `expectControl` + one real step, and that a re-talk is identical.
- `littleroot-laundry-caught-fly-landing`: female, caught. Boots on 14,9 (simulating Fly), sees Mom at 12,10, then enters May's house: LOCALID_PLAYERS_HOUSE_1F_MOM absent.
- `littleroot-laundry-not-before-sky`: no Rayquaza flag. No yard Mom (checked from 4,10). Inside Brendan's house the Mom at 2,6 (talked to from 1,6: 3-4,6 is the table) says "your eyes".
- `littleroot-laundry-waits-for-home-event`: beaten, houses state 3. No yard Mom, BRENDANS_HOUSE_MOM flag untouched.
- Harness: new `expectPartyHp` step (src/emulator/playtest.ts + unit test + README row). README tip: objects only spawn inside camera range.

## Index row
v3.20 Fold this sheet | 430 | LittlerootTown/scripts.inc (TrySetupLaundry, SetupLaundry, SetLaundryPos*, MomLaundry, Movement_MomFoldSheet, Text_MomFoldThisSheet; first line of EventScript_Mom), scripts/check_intent.cjs (I10), scripts/check_quest_chain.cjs (checkplayergender), scripts/data/quest_chains.json + quest_chain_fixtures/c430-* (2), scripts/beats.json + lib/beats.cjs (MIN_ROWS 30), scripts/check_beats.cjs (B5b walk-in, B2 anyFlag), src/emulator/playtest.ts + playtest.test.ts (expectPartyHp), playtests/README.md, 4 playtests littleroot-laundry-*, memory/claims.json
