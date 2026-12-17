@ fixture: {"expect":"fail","mentions":"FLAG_DEFEATED_RAYQUAZA_GUARDIAN","step":{"step":"littleroot-laundry","gate":{"clear":"FLAG_HIDE_LITTLEROOT_TOWN_MOM_OUTSIDE"},"entry":"LittlerootTown LittlerootTown_EventScript_TrySetupLaundry","state":{"set":["FLAG_SYS_GAME_CLEAR","FLAG_SKY_GUARDIAN_QUEST_ACTIVE"],"unset":[],"vars":{"VAR_LITTLEROOT_HOUSES_STATE_BRENDAN":5,"VAR_LITTLEROOT_HOUSES_STATE_MAY":5,"VAR_LITTLEROOT_TOWN_STATE":4}},"cases":[{"set":["FLAG_CAUGHT_RAYQUAZA_GUARDIAN"],"unset":["FLAG_DEFEATED_RAYQUAZA_GUARDIAN"]},{"set":["FLAG_DEFEATED_RAYQUAZA_GUARDIAN"],"unset":["FLAG_CAUGHT_RAYQUAZA_GUARDIAN"]}]}}
@ C430 plant: the same gate reading FLAG_CAUGHT_RAYQUAZA_GUARDIAN alone (the C429 HO-OH mistake, one legend later).
@ A player who beat Rayquaza would never see Mom in the yard. Must FAIL on case 2 (beaten).
LittlerootTown_EventScript_TrySetupLaundry::
	goto_if_lt VAR_LITTLEROOT_HOUSES_STATE_BRENDAN, 5, LittlerootTown_EventScript_LaundryNotYet
	goto_if_set FLAG_CAUGHT_RAYQUAZA_GUARDIAN, LittlerootTown_EventScript_SetupLaundry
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
