@ fixture: {"expect":"fail","mentions":"FLAG_SEAFLOOR_CAVERN_INVESTIGATED","step":{"step":"seafloor-arms-primal-kyogre","gate":{"var":"VAR_TEMP_1","value":0},"entry":"SeafloorCavern_Room9 SeafloorCavern_Room9_OnTransition","state":{"set":["FLAG_SYS_GAME_CLEAR","FLAG_ALL_SIGNS_REPORTED"],"unset":["FLAG_CAUGHT_PRIMAL_KYOGRE","FLAG_DEFEATED_PRIMAL_KYOGRE"]}}}
@ C426 finding: SeafloorCavern_Room9 before C426 (git 33e9853, the C425 commit; ec6fdbb is the fix).
@ TryShowPrimalKyogre hid KYOGRE unless FLAG_SEAFLOOR_CAVERN_INVESTIGATED was set, and only the deep-sea researcher
@ set it, so a player who walked past him never met Primal Kyogre and Birch's debrief never came. Must FAIL.
@ Copied: the map scripts and TryShow/Hide (all the arming step reaches).
SeafloorCavern_Room9_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, SeafloorCavern_Room9_OnTransition
	map_script MAP_SCRIPT_ON_RESUME, SeafloorCavern_Room9_OnResume
	.byte 0

SeafloorCavern_Room9_OnTransition:
	call SeafloorCavern_Room9_EventScript_TryShowPrimalKyogre
	end

SeafloorCavern_Room9_EventScript_TryShowPrimalKyogre::
	goto_if_set FLAG_CAUGHT_PRIMAL_KYOGRE, SeafloorCavern_Room9_EventScript_HidePrimalKyogre
	goto_if_set FLAG_DEFEATED_PRIMAL_KYOGRE, SeafloorCavern_Room9_EventScript_HidePrimalKyogre
	goto_if_unset FLAG_ALL_SIGNS_REPORTED, SeafloorCavern_Room9_EventScript_HidePrimalKyogre
	goto_if_unset FLAG_SEAFLOOR_CAVERN_INVESTIGATED, SeafloorCavern_Room9_EventScript_HidePrimalKyogre
	clearflag FLAG_HIDE_SEAFLOOR_CAVERN_ROOM_9_KYOGRE
	setvar VAR_TEMP_1, 0
	return

SeafloorCavern_Room9_EventScript_HidePrimalKyogre::
	setflag FLAG_HIDE_SEAFLOOR_CAVERN_ROOM_9_KYOGRE
	setvar VAR_TEMP_1, 1
	return
