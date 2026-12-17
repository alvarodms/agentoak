@ fixture: {"expect":"pass","step":{"step":"littleroot-laundry","gate":{"clear":"FLAG_HIDE_LITTLEROOT_TOWN_MOM_OUTSIDE"},"entry":"LittlerootTown LittlerootTown_EventScript_TrySetupLaundry","state":{"set":["FLAG_SYS_GAME_CLEAR","FLAG_SKY_GUARDIAN_QUEST_ACTIVE"],"unset":[],"vars":{"VAR_LITTLEROOT_HOUSES_STATE_BRENDAN":5,"VAR_LITTLEROOT_HOUSES_STATE_MAY":5,"VAR_LITTLEROOT_TOWN_STATE":4}},"cases":[{"set":["FLAG_CAUGHT_RAYQUAZA_GUARDIAN"],"unset":["FLAG_DEFEATED_RAYQUAZA_GUARDIAN"]},{"set":["FLAG_DEFEATED_RAYQUAZA_GUARDIAN"],"unset":["FLAG_CAUGHT_RAYQUAZA_GUARDIAN"]}]}}
@ v3.20 "Fold this sheet" gate as shipped (copied from data/maps/LittlerootTown/scripts.inc, C430): a caught
@ OR a beaten Rayquaza brings Mom out to the yard once the Lati TV home event is over. Must PASS both cases.
@ Entry is the called label (fixtures skip Q1a); the live step enters through LittlerootTown_OnTransition.
LittlerootTown_EventScript_TrySetupLaundry::
	goto_if_lt VAR_LITTLEROOT_HOUSES_STATE_BRENDAN, 5, LittlerootTown_EventScript_LaundryNotYet
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, LittlerootTown_EventScript_SetupLaundry
	goto_if_set FLAG_DEFEATED_RAYQUAZA_GUARDIAN, LittlerootTown_EventScript_SetupLaundry
LittlerootTown_EventScript_LaundryNotYet::
	return

LittlerootTown_EventScript_SetupLaundry::
	clearflag FLAG_HIDE_LITTLEROOT_TOWN_MOM_OUTSIDE
	setflag FLAG_HIDE_LITTLEROOT_TOWN_BRENDANS_HOUSE_MOM
	setflag FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_MOM
	setobjectmovementtype LOCALID_LITTLEROOT_MOM, MOVEMENT_TYPE_FACE_DOWN_AND_LEFT
	checkplayergender
	call_if_eq VAR_RESULT, MALE, LittlerootTown_EventScript_SetLaundryPosMale
	call_if_eq VAR_RESULT, FEMALE, LittlerootTown_EventScript_SetLaundryPosFemale
	return

LittlerootTown_EventScript_SetLaundryPosMale::
	setobjectxyperm LOCALID_LITTLEROOT_MOM, 3, 10
	return

LittlerootTown_EventScript_SetLaundryPosFemale::
	setobjectxyperm LOCALID_LITTLEROOT_MOM, 12, 10
	return
